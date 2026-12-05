import { bestOption, isBestAnswer } from "./scoring";
import type { ExamQuestion, Option, OptionLabel, Question } from "./types";

/**
 * Latihan per Kategori (/latihan/[subtes]): one subtest, no timer, answer revealed on demand.
 * Progress lives in the page only (one session); nothing is stored.
 */

export interface PracticeQuestion extends ExamQuestion {
  /** Tryout SKD #n the question comes from. */
  tryoutNumber: number;
}

/** What get_practice_answer returns for one question. */
export interface PracticeAnswer {
  options: Option[];
  correct?: OptionLabel;
  explanation: string;
  quickTip: string;
}

export type Verdict = "correct" | "wrong" | "revealed";

/** One question's state in a session: the option picked, and the answer once revealed. */
export interface PracticeItem {
  choice?: OptionLabel;
  answer?: PracticeAnswer;
}

/** "Figural - Serial" and "Figural Serial" are the same topic. */
export const topicKey = (subtopic: string) => subtopic.toLowerCase().replace(/[-–—_/]+/g, " ").replace(/\s+/g, " ").trim();

export interface Topic {
  key: string;
  label: string;
  count: number;
}

/** Topics of a question set with their counts, in order of first appearance. The first spelling is the label. */
export function groupTopics(questions: { subtopic: string }[]): Topic[] {
  const map = new Map<string, Topic>();
  for (const q of questions) {
    const key = topicKey(q.subtopic);
    const t = map.get(key);
    if (t) t.count++;
    else map.set(key, { key, label: q.subtopic.trim(), count: 1 });
  }
  return [...map.values()];
}

/** Fisher–Yates; `random` is injectable for tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const withAnswer = (q: PracticeQuestion, a: PracticeAnswer): Question => ({
  ...q,
  options: a.options,
  correct: a.correct,
  explanation: a.explanation,
  quickTip: a.quickTip,
});

/** null until the answer is revealed. TKP counts as correct only for the 5-point option. */
export function judge(q: PracticeQuestion, item: PracticeItem | undefined): Verdict | null {
  if (!item?.answer) return null;
  if (!item.choice) return "revealed";
  return isBestAnswer(withAnswer(q, item.answer), item.choice) ? "correct" : "wrong";
}

export const bestLabel = (q: PracticeQuestion, a: PracticeAnswer) => bestOption(withAnswer(q, a));

export interface TopicStat extends Topic {
  correct: number;
  wrong: number;
  revealed: number;
  /** Questions not revealed yet. */
  open: number;
}

export interface PracticeSummary {
  correct: number;
  wrong: number;
  revealed: number;
  open: number;
  /** Topics with at least one revealed question, weakest (lowest share correct) first. */
  topics: TopicStat[];
}

export function summarize(questions: PracticeQuestion[], items: Record<string, PracticeItem>): PracticeSummary {
  const topics = new Map<string, TopicStat>();
  const total = { correct: 0, wrong: 0, revealed: 0, open: 0 };
  for (const q of questions) {
    const key = topicKey(q.subtopic);
    let t = topics.get(key);
    if (!t) topics.set(key, (t = { key, label: q.subtopic.trim(), count: 0, correct: 0, wrong: 0, revealed: 0, open: 0 }));
    t.count++;
    const v = judge(q, items[q.id]) ?? "open";
    t[v]++;
    total[v]++;
  }
  const share = (t: TopicStat) => t.correct / (t.correct + t.wrong + t.revealed);
  return {
    ...total,
    topics: [...topics.values()].filter((t) => t.count > t.open).sort((a, b) => share(a) - share(b) || b.count - a.count),
  };
}

/** Questions to practise again: answered wrong, or revealed without answering. */
export const toRetry = (questions: PracticeQuestion[], items: Record<string, PracticeItem>) =>
  questions.filter((q) => {
    const v = judge(q, items[q.id]);
    return v === "wrong" || v === "revealed";
  });
