export type Subtes = "TWK" | "TIU" | "TKP";
export type OptionLabel = "A" | "B" | "C" | "D" | "E";

export interface Option {
  label: OptionLabel;
  text: string;
  /** TKP only: points 1–5 for this option. */
  points?: number;
}

/** A question as the player sees it during the exam: no key, no points, no explanation. */
export interface ExamQuestion {
  id: string;
  subtes: Subtes;
  subtopic: string;
  stem: string;
  options: Option[];
  imageUrl?: string | null;
}

/** A question with its answer key, for the review after the exam. */
export interface Question extends ExamQuestion {
  /** TWK/TIU only: the single correct option. */
  correct?: OptionLabel;
  explanation: string;
  /** Short trick to answer quickly ("Cara Cepat"). */
  quickTip: string;
}

export interface AnswerState {
  choice?: OptionLabel;
  flagged?: boolean;
  /** Seconds this question was on screen during the exam (lib/time-stats.ts). */
  seconds?: number;
}

export type Answers = Record<string, AnswerState>;

export type Thresholds = Record<Subtes, number>;

export interface ExamConfig {
  /** Catalog id, e.g. "skd-1". */
  id: string;
  title: string;
  durationMinutes: number;
  thresholds: Thresholds;
  /** Points for a correct TWK/TIU answer. */
  correctPoints: number;
}

export interface SubtestScore {
  subtes: Subtes;
  score: number;
  max: number;
  threshold: number;
  passed: boolean;
  correct: number;
  wrong: number;
  blank: number;
}

export interface ScoreResult {
  subtests: Record<Subtes, SubtestScore>;
  total: number;
  maxTotal: number;
  passed: boolean;
}

export interface AttemptResult extends ScoreResult {
  id: string;
  tryoutId: string;
  title: string;
  answers: Answers;
  startedAt: number;
  finishedAt: number;
  /** When time ran out: deadline - startedAt is the tryout's duration. */
  deadline: number;
}

export interface InProgressAttempt {
  id: string;
  answers: Answers;
  current: number;
  startedAt: number;
  deadline: number;
  /** This attempt's question ids in the order shown (random per attempt; older attempts have none). */
  order?: string[];
}

export interface HistoryEntry {
  /** The attempt's id, to open its result. */
  id: string;
  tryoutId: string;
  date: number;
  title: string;
  total: number;
  maxTotal: number;
  passed: boolean;
  scores: Record<Subtes, number>;
  /** Per subtest: score, maximum and passing threshold of that tryout. */
  subtests: Record<Subtes, { score: number; max: number; threshold: number }>;
}
