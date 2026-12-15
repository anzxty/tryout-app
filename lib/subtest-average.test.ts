import { describe, expect, it } from "vitest";
import { averageSubtests } from "./subtest-average";

const entry = (twk: number, tiu: number, tkp: number) => ({
  subtests: {
    TWK: { score: twk, max: 150, threshold: 65 },
    TIU: { score: tiu, max: 175, threshold: 80 },
    TKP: { score: tkp, max: 225, threshold: 166 },
  },
});

describe("averageSubtests", () => {
  it("is null with no finished tryouts", () => {
    expect(averageSubtests([])).toBeNull();
  });
  it("averages each subtest over all tryouts", () => {
    const a = averageSubtests([entry(60, 90, 170), entry(80, 70, 160), entry(70, 81, 166)])!;
    expect(a.TWK).toEqual({ score: 70, max: 150, threshold: 65 });
    expect(a.TIU.score).toBe(80.3);
    expect(a.TKP.score).toBe(165.3);
  });
});
