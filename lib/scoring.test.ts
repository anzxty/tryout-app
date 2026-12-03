import { describe, expect, it } from "vitest";
import { freeTryoutConfig as config, freeTryoutQuestions as questions } from "../data/free-tryout";
import { bestOption, scoreAttempt } from "./scoring";
import type { Answers, Question } from "./types";

function answerAll(pick: (q: Question) => string | undefined): Answers {
  const a: Answers = {};
  for (const q of questions) {
    const c = pick(q);
    if (c) a[q.id] = { choice: c as never };
  }
  return a;
}

describe("free tryout data", () => {
  it("has 5 questions per subtest", () => {
    for (const s of ["TWK", "TIU", "TKP"]) {
      expect(questions.filter((q) => q.subtes === s)).toHaveLength(5);
    }
  });

  it("TKP questions use each point value 1–5 exactly once", () => {
    for (const q of questions.filter((q) => q.subtes === "TKP")) {
      expect(q.options.map((o) => o.points).sort()).toEqual([1, 2, 3, 4, 5]);
    }
  });

  it("TWK/TIU questions have a correct answer among the options", () => {
    for (const q of questions.filter((q) => q.subtes !== "TKP")) {
      expect(q.options.some((o) => o.label === q.correct)).toBe(true);
    }
  });
});

describe("scoreAttempt", () => {
  it("scores 75 when every answer is best", () => {
    const r = scoreAttempt(questions, answerAll(bestOption), config);
    expect(r.total).toBe(75);
    expect(r.maxTotal).toBe(75);
    expect(r.passed).toBe(true);
    expect(r.subtests.TWK.correct).toBe(5);
  });

  it("scores 0 and fails when nothing is answered", () => {
    const r = scoreAttempt(questions, {}, config);
    expect(r.total).toBe(0);
    expect(r.passed).toBe(false);
    expect(r.subtests.TKP.blank).toBe(5);
  });

  it("gives TKP 5 points when every lowest option is chosen", () => {
    const answers = answerAll((q) =>
      q.subtes === "TKP" ? q.options.find((o) => o.points === 1)!.label : undefined,
    );
    const r = scoreAttempt(questions, answers, config);
    expect(r.subtests.TKP.score).toBe(5);
    expect(r.subtests.TKP.wrong).toBe(5);
  });

  it("gives 0 for a wrong TWK/TIU answer", () => {
    const answers = answerAll((q) =>
      q.subtes === "TKP" ? undefined : q.options.find((o) => o.label !== q.correct)!.label,
    );
    const r = scoreAttempt(questions, answers, config);
    expect(r.subtests.TWK.score).toBe(0);
    expect(r.subtests.TIU.wrong).toBe(5);
  });

  it("passes a subtest exactly at the threshold", () => {
    const fake: Question[] = [
      { id: "x", subtes: "TWK", subtopic: "", stem: "", correct: "A", explanation: "", quickTip: "", options: [{ label: "A", text: "" }] },
    ];
    const r = scoreAttempt(fake, { x: { choice: "A" } }, { ...config, thresholds: { TWK: 5, TIU: 0, TKP: 0 } });
    expect(r.subtests.TWK.passed).toBe(true);
    const r2 = scoreAttempt(fake, { x: { choice: "A" } }, { ...config, thresholds: { TWK: 6, TIU: 0, TKP: 0 } });
    expect(r2.subtests.TWK.passed).toBe(false);
  });
});
