"use client";

import { createClient } from "./supabase/client";
import type { ExamConfig, ExamQuestion, Option, Question, Subtes, Thresholds } from "./types";

/**
 * Tryouts and their questions come from Supabase.
 * - get_tryout(): a published tryout without the answer key (checked against the user's plan).
 * - get_attempt_review(): the key + explanations, only for the user's own finished attempt.
 * Scoring happens in the database (submit_attempt in lib/attempts.ts).
 */

export class TryoutLockedError extends Error {}

interface TryoutPayload {
  id: string;
  title: string;
  duration_minutes: number;
  thresholds: Thresholds;
  correct_points: number;
  questions: { id: string; subtes: Subtes; subtopic: string; stem: string; image_url: string | null; options: Option[] }[];
}

export async function getTryout(id: string): Promise<{ config: ExamConfig; questions: ExamQuestion[] } | null> {
  const { data, error } = await createClient().rpc("get_tryout", { p_tryout: id });
  if (error) {
    if (error.code === "42501") throw new TryoutLockedError(error.message);
    throw error;
  }
  const t = data as TryoutPayload | null;
  if (!t) return null;
  return {
    config: {
      id: t.id,
      title: t.title,
      durationMinutes: t.duration_minutes,
      thresholds: t.thresholds,
      correctPoints: t.correct_points,
    },
    questions: t.questions.map((q) => ({
      id: q.id,
      subtes: q.subtes,
      subtopic: q.subtopic,
      stem: q.stem,
      options: q.options,
      imageUrl: q.image_url,
    })),
  };
}

interface ReviewRow {
  id: string;
  subtes: Subtes;
  subtopic: string;
  stem: string;
  image_url: string | null;
  options: Option[];
  correct: Question["correct"] | null;
  explanation: string;
  quick_tip: string;
}

export async function getAttemptReview(attemptId: string): Promise<Question[]> {
  const { data, error } = await createClient().rpc("get_attempt_review", { p_attempt: attemptId });
  if (error) throw error;
  return ((data as ReviewRow[] | null) ?? []).map((q) => ({
    id: q.id,
    subtes: q.subtes,
    subtopic: q.subtopic,
    stem: q.stem,
    imageUrl: q.image_url,
    options: q.options,
    correct: q.correct ?? undefined,
    explanation: q.explanation,
    quickTip: q.quick_tip,
  }));
}

/** Ids of the tryouts that are published (have questions), e.g. ["skd-1", "skd-2"]. */
export async function getPublishedTryoutIds(): Promise<string[]> {
  const { data, error } = await createClient().from("tryouts").select("id").eq("status", "published");
  if (error) throw error;
  return (data ?? []).map((r) => r.id as string);
}

/** Page that plays a tryout. Tryout SKD #1 keeps its short /tryout link. */
export function tryoutHref(id: string): string {
  return id === "skd-1" ? "/tryout" : `/tryout/${id}`;
}

/** A published Tryout tambahan (#14 and up), and whether the signed-in user can open it. */
export interface ExtraTryout {
  id: string;
  number: number;
  title: string;
  owned: boolean;
}

export interface ExtraTryouts {
  /** Paid Tryout tambahan slots. Slot n opens the n-th published Tryout tambahan, in publish order. */
  slots: number;
  admin: boolean;
  /** Published Tryout tambahan in unlock order. */
  tryouts: ExtraTryout[];
  /** Paid slots still waiting for a Tryout tambahan to be published. */
  pending: number;
}

/** Tryout tambahan and the slots of the signed-in user (get_extra_tryouts). Admins own all. */
export async function getExtraTryouts(): Promise<ExtraTryouts> {
  const { data, error } = await createClient().rpc("get_extra_tryouts");
  if (error) throw error;
  const d = data as { slots: number; admin: boolean; tryouts: ExtraTryout[] };
  return { ...d, pending: d.admin ? 0 : Math.max(0, d.slots - d.tryouts.length) };
}

/** DEMO ONLY: buys one Tryout tambahan slot after the simulated payment (demo_buy_tryout). Returns the slot count. */
export async function buyTryoutDemo(): Promise<number> {
  const { data, error } = await createClient().rpc("demo_buy_tryout");
  if (error) throw error;
  return data as number;
}
