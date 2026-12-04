"use client";

import { useEffect, useState } from "react";
import { createClient } from "./supabase/client";
import { EXAM_FORMAT } from "./exam-format";
import { imageKey, isImageFileName, type ImportRow } from "./question-import";
import type { Subtes } from "./types";

/** Question bank admin (/dashboard/bank-soal). Every call is checked again in the database (is_admin). */

let adminCache: Promise<boolean> | null = null;
let adminCacheUser: string | null = null;

export function useIsAdmin(userId: string | undefined): boolean {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (!userId) return setAdmin(false);
    if (adminCacheUser !== userId || !adminCache) {
      adminCacheUser = userId;
      adminCache = Promise.resolve(createClient().rpc("is_admin")).then(({ data }) => data === true);
    }
    let active = true;
    adminCache.then((v) => active && setAdmin(v));
    return () => {
      active = false;
    };
  }, [userId]);
  return admin;
}

export interface AdminTryout {
  id: string;
  number: number;
  title: string;
  min_plan: string;
  status: "draft" | "published";
  duration_minutes: number;
  published_at: string | null;
}

export async function listTryouts(): Promise<AdminTryout[]> {
  const { data, error } = await createClient()
    .from("tryouts")
    .select("id, number, title, min_plan, status, duration_minutes, published_at")
    .order("number");
  if (error) throw error;
  return (data ?? []) as AdminTryout[];
}

export interface BankQuestion {
  id: string;
  subtes: Subtes;
  subtopic: string;
  stem: string;
  image_url: string | null;
  correct: string | null;
  tryout_id: string | null;
  position: number | null;
  created_at: string;
}

export const PAGE_SIZE = 20;

export async function listQuestions(opts: {
  subtes?: Subtes;
  status?: "unused" | "used";
  tryoutId?: string;
  page?: number;
}): Promise<{ rows: BankQuestion[]; count: number }> {
  let q = createClient()
    .from("questions")
    .select("id, subtes, subtopic, stem, image_url, correct, tryout_id, position, created_at", { count: "exact" });
  if (opts.subtes) q = q.eq("subtes", opts.subtes);
  if (opts.status === "unused") q = q.is("tryout_id", null);
  if (opts.status === "used") q = q.not("tryout_id", "is", null);
  if (opts.tryoutId) q = q.eq("tryout_id", opts.tryoutId).order("position");
  else q = q.order("created_at", { ascending: false }).order("id");
  const page = opts.page ?? 0;
  const { data, error, count } = await q.range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  if (error) throw error;
  return { rows: (data ?? []) as BankQuestion[], count: count ?? 0 };
}

const IMAGE_BUCKET = "question-images";

/**
 * Uploads the ZIP images that rows refer to by file name (each once, into a fresh folder) and returns
 * the rows with public URLs in image_url, plus the stored paths (to remove them if the import fails).
 */
export async function uploadQuestionImages(
  rows: ImportRow[],
  images: ReadonlyMap<string, File>,
): Promise<{ rows: ImportRow[]; paths: string[] }> {
  const storage = createClient().storage.from(IMAGE_BUCKET);
  const folder = crypto.randomUUID();
  const urls = new Map<string, string>();
  const paths: string[] = [];
  try {
    const names = new Set(rows.map((r) => r.image_url).filter((u): u is string => !!u && isImageFileName(u)).map(imageKey));
    for (const key of names) {
      const file = images.get(key);
      if (!file) throw new Error(`Gambar ${key} tidak ada di ZIP.`);
      // Storage keys: keep it to safe characters (spaces etc. become "-").
      const path = `${folder}/${file.name.replace(/[^\w.-]+/g, "-")}`;
      const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw new Error(`Gagal mengunggah ${file.name}: ${error.message}`);
      paths.push(path);
      urls.set(key, storage.getPublicUrl(path).data.publicUrl);
    }
  } catch (e) {
    await removeQuestionImages(paths);
    throw e;
  }
  return {
    rows: rows.map((r) => {
      const url = r.image_url ? urls.get(imageKey(r.image_url)) : undefined;
      return url && !r.image_url!.startsWith("https://") ? { ...r, image_url: url } : r;
    }),
    paths,
  };
}

export async function removeQuestionImages(paths: string[]): Promise<void> {
  if (paths.length) await createClient().storage.from(IMAGE_BUCKET).remove(paths);
}

/**
 * Saves one file as Tryout SKD #number (a draft), in the current EXAM_FORMAT, questions in file order
 * (TWK, then TIU, then TKP). All or nothing: returns the duplicate row numbers instead if any question
 * is already in the bank.
 */
export async function importTryout(number: number, rows: ImportRow[]): Promise<{ id?: string; duplicates?: number[] }> {
  const { data, error } = await createClient().rpc("import_tryout", {
    p_number: number,
    p_rows: rows,
    p_twk: EXAM_FORMAT.perSubtest.TWK,
    p_tiu: EXAM_FORMAT.perSubtest.TIU,
    p_tkp: EXAM_FORMAT.perSubtest.TKP,
    p_minutes: EXAM_FORMAT.minutes,
    p_thresholds: EXAM_FORMAT.thresholds,
    p_correct_points: EXAM_FORMAT.correctPoints,
  });
  if (error) throw error;
  return data as { id?: string; duplicates?: number[] };
}

export async function publishTryout(id: string): Promise<void> {
  const { error } = await createClient().rpc("publish_tryout", { p_id: id });
  if (error) throw error;
}

/** Storage path of an image uploaded to the question-images bucket, from its public URL. */
const storedImagePath = (url: string | null) => url?.split(`/object/public/${IMAGE_BUCKET}/`)[1] ?? null;

/** Deletes a draft with its questions (so the file can be uploaded again) and the images it uploaded. */
export async function discardTryout(id: string): Promise<void> {
  const db = createClient();
  const { data: imgs } = await db.from("questions").select("image_url").eq("tryout_id", id).not("image_url", "is", null);
  const { error } = await db.rpc("discard_tryout", { p_id: id });
  if (error) throw error;
  const paths = [...new Set((imgs ?? []).map((q) => storedImagePath(q.image_url as string | null)).filter((p): p is string => !!p))];
  await removeQuestionImages(paths).catch(() => undefined);
}

/** Only unused questions can be deleted (enforced by RLS). */
export async function deleteQuestion(id: string): Promise<void> {
  const { error, count } = await createClient().from("questions").delete({ count: "exact" }).eq("id", id).is("tryout_id", null);
  if (error) throw error;
  if (!count) throw new Error("Soal sudah dipakai di tryout dan tidak bisa dihapus.");
}
