import type { Subtes } from "./types";

/**
 * Size of one Tryout SKD. Every tryout (free and paid) uses this format.
 * The admin generator builds new tryouts with these values; published tryouts keep the values they were built with.
 *
 * Official SKD 2026 format: 110 questions (30 TWK, 35 TIU, 45 TKP), 100 minutes,
 * max 150/175/225 (550), passing grades 65/80/166.
 */
export const EXAM_FORMAT: {
  questionsPerTryout: number;
  perSubtest: Record<Subtes, number>;
  minutes: number;
  thresholds: Record<Subtes, number>;
  correctPoints: number;
} = {
  questionsPerTryout: 110,
  perSubtest: { TWK: 30, TIU: 35, TKP: 45 },
  minutes: 100,
  thresholds: { TWK: 65, TIU: 80, TKP: 166 },
  correctPoints: 5,
};

/** "110 soal · 100 menit" */
export const EXAM_FORMAT_LABEL = `${EXAM_FORMAT.questionsPerTryout} soal · ${EXAM_FORMAT.minutes} menit`;
