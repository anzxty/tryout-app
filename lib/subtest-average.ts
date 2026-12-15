import { SUBTESTS } from "./scoring";
import type { HistoryEntry, Subtes } from "./types";

export interface SubtestAverage {
  score: number;
  max: number;
  threshold: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Average score per subtest over all finished tryouts, with the average maximum and passing
 * threshold of those tryouts (they can differ per tryout). Null when nothing is finished yet.
 */
export function averageSubtests(history: Pick<HistoryEntry, "subtests">[]): Record<Subtes, SubtestAverage> | null {
  if (!history.length) return null;
  const n = history.length;
  const avg = (s: Subtes, k: keyof SubtestAverage) => history.reduce((sum, h) => sum + h.subtests[s][k], 0) / n;
  return Object.fromEntries(
    SUBTESTS.map((s) => [s, { score: round1(avg(s, "score")), max: Math.round(avg(s, "max")), threshold: Math.round(avg(s, "threshold")) }]),
  ) as Record<Subtes, SubtestAverage>;
}
