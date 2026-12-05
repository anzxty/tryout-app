import { describe, expect, it } from "vitest";
import { groupTopics, judge, shuffle, summarize, toRetry, topicKey, type PracticeAnswer, type PracticeQuestion } from "./practice";

const opts = (["A", "B", "C", "D", "E"] as const).map((label) => ({ label, text: `Opsi ${label}` }));
const q = (id: string, subtopic: string, subtes: "TIU" | "TKP" = "TIU"): PracticeQuestion => ({
  id,
  subtes,
  subtopic,
  stem: `Soal ${id}`,
  options: opts,
  tryoutNumber: 1,
});
const tiuAnswer: PracticeAnswer = { options: opts, correct: "C", explanation: "x", quickTip: "y" };
const tkpAnswer: PracticeAnswer = {
  options: opts.map((o, i) => ({ ...o, points: [2, 5, 3, 4, 1][i] })),
  explanation: "x",
  quickTip: "",
};

describe("topics", () => {
  it("treats dash and spacing variants as one topic", () => {
    expect(topicKey("Figural - Serial")).toBe(topicKey("figural  serial"));
    expect(topicKey("Figural - Serial")).not.toBe(topicKey("Figural - Analogi"));
  });

  it("groups with counts and keeps the first spelling", () => {
    expect(groupTopics([q("1", "Figural Serial"), q("2", "Figural - Serial"), q("3", "Deret Angka")])).toEqual([
      { key: "figural serial", label: "Figural Serial", count: 2 },
      { key: "deret angka", label: "Deret Angka", count: 1 },
    ]);
  });
});

describe("shuffle", () => {
  it("keeps every item and leaves the input alone", () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffle(input, () => 0);
    expect(out).toHaveLength(5);
    expect([...out].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("judge", () => {
  it("is null until revealed, then correct / wrong / revealed", () => {
    expect(judge(q("1", "x"), { choice: "C" })).toBeNull();
    expect(judge(q("1", "x"), { choice: "C", answer: tiuAnswer })).toBe("correct");
    expect(judge(q("1", "x"), { choice: "A", answer: tiuAnswer })).toBe("wrong");
    expect(judge(q("1", "x"), { answer: tiuAnswer })).toBe("revealed");
  });

  it("TKP is correct only for the 5-point option", () => {
    expect(judge(q("1", "x", "TKP"), { choice: "B", answer: tkpAnswer })).toBe("correct");
    expect(judge(q("1", "x", "TKP"), { choice: "D", answer: tkpAnswer })).toBe("wrong");
  });
});

describe("summary and retry", () => {
  const qs = [q("1", "Deret Angka"), q("2", "Deret Angka"), q("3", "Silogisme"), q("4", "Silogisme"), q("5", "Analitis")];
  const items = {
    "1": { choice: "C" as const, answer: tiuAnswer },
    "2": { choice: "A" as const, answer: tiuAnswer },
    "3": { choice: "C" as const, answer: tiuAnswer },
    "4": { answer: tiuAnswer },
  };

  it("counts totals and orders topics weakest first, skipping untouched ones", () => {
    const s = summarize(qs, items);
    expect([s.correct, s.wrong, s.revealed, s.open]).toEqual([2, 1, 1, 1]);
    expect(s.topics.map((t) => [t.label, t.correct, t.wrong + t.revealed])).toEqual([
      ["Deret Angka", 1, 1],
      ["Silogisme", 1, 1],
    ]);
  });

  it("retries wrong and revealed-without-answer questions", () => {
    expect(toRetry(qs, items).map((x) => x.id)).toEqual(["2", "4"]);
  });
});
