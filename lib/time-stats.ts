import { SUBTESTS } from "./scoring";
import type { Answers, Subtes } from "./types";

/**
 * Time per question. While the exam runs, every second the question is on screen (tab visible)
 * is added to answers[questionId].seconds, so the result page can show where time went.
 * Attempts from before this was recorded have no seconds at all.
 */
export function addSeconds(answers: Answers, pending: Record<string, number>): Answers {
  const ids = Object.keys(pending).filter((id) => pending[id] > 0);
  if (!ids.length) return answers;
  const next = { ...answers };
  for (const id of ids) next[id] = { ...next[id], seconds: Math.round(((next[id]?.seconds ?? 0) + pending[id]) * 10) / 10 };
  return next;
}

export interface TimeStats {
  /** Seconds over all questions, and the average per question that got any time (opened). */
  total: number;
  average: number;
  /** seen = questions with time, count = all questions of the subtest. */
  perSubtest: Record<Subtes, { total: number; average: number; seen: number; count: number }>;
  /** Questions that took longest, slowest first, with their number in the attempt's order. */
  slowest: { n: number; id: string; seconds: number }[];
}

const secondsOf = (answers: Answers, id: string) => {
  const s = answers[id]?.seconds;
  return typeof s === "number" && Number.isFinite(s) && s > 0 ? s : 0;
};

/** Null when the attempt has no recorded time (older attempts). Questions are in the attempt's order. */
export function timeStats(questions: { id: string; subtes: Subtes }[], answers: Answers, slowestCount = 5): TimeStats | null {
  const times = questions.map((q, i) => ({ n: i + 1, id: q.id, subtes: q.subtes, seconds: secondsOf(answers, q.id) }));
  const total = times.reduce((s, t) => s + t.seconds, 0);
  if (!total) return null;
  const perSubtest = Object.fromEntries(
    SUBTESTS.map((s) => {
      const list = times.filter((t) => t.subtes === s);
      const sum = list.reduce((acc, t) => acc + t.seconds, 0);
      const seen = list.filter((t) => t.seconds > 0).length;
      return [s, { total: sum, average: seen ? sum / seen : 0, seen, count: list.length }];
    }),
  ) as TimeStats["perSubtest"];
  const slowest = times
    .filter((t) => t.seconds > 0)
    .sort((a, b) => b.seconds - a.seconds || a.n - b.n)
    .slice(0, slowestCount)
    .map(({ n, id, seconds }) => ({ n, id, seconds }));
  return { total, average: total / times.filter((t) => t.seconds > 0).length, perSubtest, slowest };
}

/** "45 dtk", "1 mnt 5 dtk". */
export function formatSeconds(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  return m > 0 ? `${m} mnt ${s % 60} dtk` : `${s} dtk`;
}
