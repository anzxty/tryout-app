"use client";

import { createClient } from "./supabase/client";
import type { PracticeAnswer, PracticeQuestion } from "./practice";
import type { Option, OptionLabel, Subtes } from "./types";

/** Latihan per Kategori data. Both functions check for Paket Lengkap in the database. */

export class PracticeLockedError extends Error {}

interface QuestionRow {
  id: string;
  subtes: Subtes;
  subtopic: string;
  stem: string;
  image_url: string | null;
  tryout_number: number;
  options: Option[];
}

export async function getPracticeQuestions(subtes: Subtes): Promise<PracticeQuestion[]> {
  const { data, error } = await createClient().rpc("get_practice_questions", { p_subtes: subtes });
  if (error) {
    if (error.code === "42501") throw new PracticeLockedError(error.message);
    throw error;
  }
  return ((data as QuestionRow[] | null) ?? []).map((q) => ({
    id: q.id,
    subtes: q.subtes,
    subtopic: q.subtopic,
    stem: q.stem,
    imageUrl: q.image_url,
    options: q.options,
    tryoutNumber: q.tryout_number,
  }));
}

export async function getPracticeAnswer(questionId: string): Promise<PracticeAnswer> {
  const { data, error } = await createClient().rpc("get_practice_answer", { p_question: questionId });
  if (error) throw error;
  const a = data as { options: Option[]; correct: OptionLabel | null; explanation: string; quick_tip: string } | null;
  if (!a) throw new Error("Soal tidak ditemukan.");
  return { options: a.options, correct: a.correct ?? undefined, explanation: a.explanation, quickTip: a.quick_tip };
}
