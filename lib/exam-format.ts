import type { Subtes } from "./types";

/**
 * Size of one Tryout SKD. Every tryout (free and paid) uses this format.
 * The admin generator builds new tryouts with these values; published tryouts keep the values they were built with.
 *
 * Draft version: 15 questions (5 per subtest), 15 minutes.
 * Launch version: switch to the official SKD 2026 format:
 *   questionsPerTryout: 110, perSubtest: { TWK: 30, TIU: 35, TKP: 45 }, minutes: 100,
 *   thresholds: { TWK: 65, TIU: 80, TKP: 166 }
 */
export const EXAM_FORMAT: {
  questionsPerTryout: number;
  perSubtest: Record<Subtes, number>;
  minutes: number;
  thresholds: Record<Subtes, number>;
  correctPoints: number;
} = {
  questionsPerTryout: 15,
  perSubtest: { TWK: 5, TIU: 5, TKP: 5 },
  minutes: 15,
  // Scaled from the full SKD (65/150, 80/175, 166/225) to 25 points per subtest.
  thresholds: { TWK: 11, TIU: 12, TKP: 19 },
  correctPoints: 5,
};

/** "15 soal · 15 menit" */
export const EXAM_FORMAT_LABEL = `${EXAM_FORMAT.questionsPerTryout} soal · ${EXAM_FORMAT.minutes} menit`;
