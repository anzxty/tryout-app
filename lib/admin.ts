"use client";

import { useEffect, useState } from "react";
import { createClient } from "./supabase/client";
import { EXAM_FORMAT } from "./exam-format";
import type { ImportRow } from "./question-import";
import type { Subtes } from "./types";

/** Question bank admin (/dashboard/bank-soal). Every call is checked again in the database (is_admin). */

const SUBTESTS: Subtes[] = ["TWK", "TIU", "TKP"];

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

export type BankStats = Record<Subtes, { total: number; unused: number }>;

export async function getBankStats(): Promise<BankStats> {
  const db = createClient();
  const counts = await Promise.all(
    SUBTESTS.flatMap((s) => [
      db.from("questions").select("id", { count: "exact", head: true }).eq("subtes", s),
      db.from("questions").select("id", { count: "exact", head: true }).eq("subtes", s).is("tryout_id", null),
    ]),
  );
  const err = counts.find((c) => c.error)?.error;
  if (err) throw err;
  return Object.fromEntries(
    SUBTESTS.map((s, i) => [s, { total: counts[i * 2].count ?? 0, unused: counts[i * 2 + 1].count ?? 0 }]),
  ) as BankStats;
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
    .select("id, subtes, subtopic, stem, correct, tryout_id, position, created_at", { count: "exact" });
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

export async function importQuestions(rows: ImportRow[]): Promise<{ inserted?: number; duplicates?: number[] }> {
  const { data, error } = await createClient().rpc("import_questions", { p_rows: rows });
  if (error) throw error;
  return data as { inserted?: number; duplicates?: number[] };
}

/** Builds Tryout SKD #n as a draft from unused questions, in the current EXAM_FORMAT. */
export async function generateTryout(number: number): Promise<string> {
  const { data, error } = await createClient().rpc("generate_tryout", {
    p_number: number,
    p_twk: EXAM_FORMAT.perSubtest.TWK,
    p_tiu: EXAM_FORMAT.perSubtest.TIU,
    p_tkp: EXAM_FORMAT.perSubtest.TKP,
    p_minutes: EXAM_FORMAT.minutes,
    p_thresholds: EXAM_FORMAT.thresholds,
    p_correct_points: EXAM_FORMAT.correctPoints,
  });
  if (error) throw error;
  return data as string;
}

export async function publishTryout(id: string): Promise<void> {
  const { error } = await createClient().rpc("publish_tryout", { p_id: id });
  if (error) throw error;
}

export async function discardTryout(id: string): Promise<void> {
  const { error } = await createClient().rpc("discard_tryout", { p_id: id });
  if (error) throw error;
}

/** Only unused questions can be deleted (enforced by RLS). */
export async function deleteQuestion(id: string): Promise<void> {
  const { error, count } = await createClient().from("questions").delete({ count: "exact" }).eq("id", id).is("tryout_id", null);
  if (error) throw error;
  if (!count) throw new Error("Soal sudah dipakai di tryout dan tidak bisa dihapus.");
}
