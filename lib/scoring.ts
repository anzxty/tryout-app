import type {
  Answers,
  ExamConfig,
  OptionLabel,
  Question,
  ScoreResult,
  Subtes,
  SubtestScore,
} from "./types";

export const SUBTESTS: Subtes[] = ["TWK", "TIU", "TKP"];

export const SUBTEST_NAMES: Record<Subtes, string> = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
};

/** Points for one question, following the 2026 SKD rules. */
export function scoreQuestion(q: Question, choice: OptionLabel | undefined, correctPoints: number): number {
  if (!choice) return 0;
  if (q.subtes === "TKP") {
    return q.options.find((o) => o.label === choice)?.points ?? 0;
  }
  return choice === q.correct ? correctPoints : 0;
}

/** Highest points available for one question. */
export function maxForQuestion(q: Question, correctPoints: number): number {
  if (q.subtes === "TKP") return Math.max(...q.options.map((o) => o.points ?? 0));
  return correctPoints;
}

/** True when the choice is the best answer (correct for TWK/TIU, top points for TKP). */
export function isBestAnswer(q: Question, choice: OptionLabel | undefined): boolean {
  if (!choice) return false;
  if (q.subtes === "TKP") {
    const pts = q.options.find((o) => o.label === choice)?.points ?? 0;
    return pts === maxForQuestion(q, 0);
  }
  return choice === q.correct;
}

export function bestOption(q: Question): OptionLabel {
  if (q.subtes !== "TKP") return q.correct!;
  return q.options.reduce((a, b) => ((b.points ?? 0) > (a.points ?? 0) ? b : a)).label;
}

export function scoreAttempt(questions: Question[], answers: Answers, config: ExamConfig): ScoreResult {
  const subtests = {} as Record<Subtes, SubtestScore>;
  for (const s of SUBTESTS) {
    subtests[s] = {
      subtes: s,
      score: 0,
      max: 0,
      threshold: config.thresholds[s],
      passed: false,
      correct: 0,
      wrong: 0,
      blank: 0,
    };
  }

  for (const q of questions) {
    const row = subtests[q.subtes];
    const choice = answers[q.id]?.choice;
    row.max += maxForQuestion(q, config.correctPoints);
    row.score += scoreQuestion(q, choice, config.correctPoints);
    if (!choice) row.blank += 1;
    else if (isBestAnswer(q, choice)) row.correct += 1;
    else row.wrong += 1;
  }

  let total = 0;
  let maxTotal = 0;
  for (const s of SUBTESTS) {
    subtests[s].passed = subtests[s].score >= subtests[s].threshold;
    total += subtests[s].score;
    maxTotal += subtests[s].max;
  }

  return {
    subtests,
    total,
    maxTotal,
    passed: SUBTESTS.every((s) => subtests[s].passed),
  };
}
