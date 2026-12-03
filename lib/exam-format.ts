import type { Subtes } from "./types";

/**
 * Size of one Tryout SKD. Every tryout (free and paid) uses this format.
 *
 * Draft version: 15 questions (5 per subtest), 15 minutes.
 * Launch version: switch to the official SKD 2026 format:
 *   questionsPerTryout: 110, perSubtest: { TWK: 30, TIU: 35, TKP: 45 }, minutes: 100
 */
export const EXAM_FORMAT: { questionsPerTryout: number; perSubtest: Record<Subtes, number>; minutes: number } = {
  questionsPerTryout: 15,
  perSubtest: { TWK: 5, TIU: 5, TKP: 5 },
  minutes: 15,
};

/** "15 soal · 15 menit" */
export const EXAM_FORMAT_LABEL = `${EXAM_FORMAT.questionsPerTryout} soal · ${EXAM_FORMAT.minutes} menit`;
