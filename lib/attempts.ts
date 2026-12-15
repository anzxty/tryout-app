"use client";

import { EXAM_FORMAT } from "./exam-format";
import { createClient } from "./supabase/client";
import type { Answers, AttemptResult, HistoryEntry, InProgressAttempt, ScoreResult, Subtes } from "./types";

/**
 * Tryout attempts in Supabase (`attempts` table). RLS limits every query to the signed-in user.
 * - in_progress row = the exam being taken (answers + current question + deadline)
 * - finished rows   = the result page (latest) and the history
 */

interface AttemptRow {
  id: string;
  tryout_id: string;
  title: string;
  status: "in_progress" | "finished";
  answers: Answers;
  current_index: number;
  question_order: string[] | null;
  started_at: string;
  deadline: string;
  finished_at: string | null;
  total: number | null;
  max_total: number | null;
  passed: boolean | null;
  subtests: ScoreResult["subtests"] | null;
}

const ms = (iso: string) => new Date(iso).getTime();
const iso = (t: number) => new Date(t).toISOString();

function toInProgress(r: AttemptRow): InProgressAttempt {
  return { id: r.id, answers: r.answers ?? {}, current: r.current_index, startedAt: ms(r.started_at), deadline: ms(r.deadline), order: r.question_order ?? undefined };
}

function toResult(r: AttemptRow): AttemptResult {
  return {
    id: r.id,
    tryoutId: r.tryout_id,
    title: r.title,
    subtests: r.subtests!,
    total: r.total!,
    maxTotal: r.max_total!,
    passed: r.passed!,
    answers: r.answers ?? {},
    startedAt: ms(r.started_at),
    finishedAt: ms(r.finished_at!),
    deadline: ms(r.deadline),
  };
}

export async function getOpenAttempt(tryoutId: string): Promise<InProgressAttempt | null> {
  const { data, error } = await createClient()
    .from("attempts")
    .select("*")
    .eq("tryout_id", tryoutId)
    .eq("status", "in_progress")
    .maybeSingle<AttemptRow>();
  if (error) throw error;
  return data ? toInProgress(data) : null;
}

/** The database sets the title, start time and deadline from the tryout (see attempts_set_clock). */
export async function startAttempt(tryoutId: string, title: string, durationMinutes: number): Promise<InProgressAttempt> {
  const now = Date.now();
  const { data, error } = await createClient()
    .from("attempts")
    .insert({ tryout_id: tryoutId, title, started_at: iso(now), deadline: iso(now + durationMinutes * 60_000) })
    .select("*")
    .single<AttemptRow>();
  if (error) {
    // Already started on another device: continue that one.
    if (error.code === "23505") {
      const open = await getOpenAttempt(tryoutId);
      if (open) return open;
    }
    throw error;
  }
  return toInProgress(data);
}

export async function saveProgress(a: InProgressAttempt): Promise<void> {
  const { error } = await createClient()
    .from("attempts")
    .update({ answers: a.answers, current_index: a.current })
    .eq("id", a.id)
    .eq("status", "in_progress");
  if (error) throw error;
}

/** Hands in the attempt. The database scores it against the answer key, which never reaches the browser. */
export async function finishAttempt(a: InProgressAttempt): Promise<void> {
  const { error } = await createClient().rpc("submit_attempt", { p_attempt: a.id, p_answers: a.answers });
  if (error) throw error;
}

/** The latest finished attempt at one tryout (score and date only), or null if there is none. */
export interface FinishedSummary {
  id: string;
  total: number;
  maxTotal: number;
  passed: boolean;
  finishedAt: number;
}

export async function getFinishedAttempt(tryoutId: string): Promise<FinishedSummary | null> {
  const { data, error } = await createClient()
    .from("attempts")
    .select("id, total, max_total, passed, finished_at")
    .eq("tryout_id", tryoutId)
    .eq("status", "finished")
    .order("finished_at", { ascending: false })
    .limit(1)
    .maybeSingle<Pick<AttemptRow, "id" | "total" | "max_total" | "passed" | "finished_at">>();
  if (error) throw error;
  return data ? { id: data.id, total: data.total!, maxTotal: data.max_total!, passed: data.passed!, finishedAt: ms(data.finished_at!) } : null;
}

/** One finished attempt of the signed-in user, with answers (null if not theirs or not finished). */
export async function getAttemptResult(attemptId: string): Promise<AttemptResult | null> {
  const { data, error } = await createClient()
    .from("attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("status", "finished")
    .maybeSingle<AttemptRow>();
  if (error) throw error;
  return data ? toResult(data) : null;
}

/** Most recent finished attempt, with answers, for the result page. */
export async function getLatestResult(): Promise<AttemptResult | null> {
  const { data, error } = await createClient()
    .from("attempts")
    .select("*")
    .eq("status", "finished")
    .order("finished_at", { ascending: false })
    .limit(1)
    .maybeSingle<AttemptRow>();
  if (error) throw error;
  return data ? toResult(data) : null;
}

/** Finished attempts, newest first, without answers. */
export async function getHistory(limit = 20): Promise<HistoryEntry[]> {
  const { data, error } = await createClient()
    .from("attempts")
    .select("id, tryout_id, finished_at, title, total, max_total, passed, subtests")
    .eq("status", "finished")
    .order("finished_at", { ascending: false })
    .limit(limit)
    .returns<Pick<AttemptRow, "id" | "tryout_id" | "finished_at" | "title" | "total" | "max_total" | "passed" | "subtests">[]>();
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    tryoutId: r.tryout_id,
    date: ms(r.finished_at!),
    title: r.title,
    total: r.total!,
    maxTotal: r.max_total!,
    passed: r.passed!,
    scores: Object.fromEntries((["TWK", "TIU", "TKP"] as Subtes[]).map((s) => [s, r.subtests?.[s]?.score ?? 0])) as Record<Subtes, number>,
    subtests: Object.fromEntries(
      (["TWK", "TIU", "TKP"] as Subtes[]).map((s) => [
        s,
        {
          score: r.subtests?.[s]?.score ?? 0,
          max: r.subtests?.[s]?.max ?? EXAM_FORMAT.perSubtest[s] * EXAM_FORMAT.correctPoints,
          threshold: r.subtests?.[s]?.threshold ?? EXAM_FORMAT.thresholds[s],
        },
      ]),
    ) as HistoryEntry["subtests"],
  }));
}
