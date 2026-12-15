import { describe, expect, it } from "vitest";
import { addSeconds, formatSeconds, timeStats } from "./time-stats";
import type { Subtes } from "./types";

const qs: { id: string; subtes: Subtes }[] = [
  { id: "a", subtes: "TWK" },
  { id: "b", subtes: "TWK" },
  { id: "c", subtes: "TIU" },
  { id: "d", subtes: "TKP" },
];

describe("addSeconds", () => {
  it("adds pending seconds and keeps the choice", () => {
    const next = addSeconds({ a: { choice: "B", seconds: 10 } }, { a: 5, c: 3 });
    expect(next).toEqual({ a: { choice: "B", seconds: 15 }, c: { seconds: 3 } });
  });
  it("returns the same object when nothing is pending", () => {
    const answers = { a: { choice: "A" as const } };
    expect(addSeconds(answers, {})).toBe(answers);
    expect(addSeconds(answers, { a: 0 })).toBe(answers);
  });
});

describe("timeStats", () => {
  it("is null without recorded time", () => {
    expect(timeStats(qs, { a: { choice: "A" } })).toBeNull();
  });
  it("averages over the questions that got time and lists the slowest", () => {
    const t = timeStats(qs, { a: { seconds: 30 }, b: { seconds: 90 }, c: { seconds: 120 }, d: { seconds: -4 } })!;
    expect(t.total).toBe(240);
    expect(t.average).toBe(80);
    expect(t.perSubtest.TWK).toEqual({ total: 120, average: 60, seen: 2, count: 2 });
    expect(t.perSubtest.TKP).toEqual({ total: 0, average: 0, seen: 0, count: 1 });
    expect(t.slowest).toEqual([
      { n: 3, id: "c", seconds: 120 },
      { n: 2, id: "b", seconds: 90 },
      { n: 1, id: "a", seconds: 30 },
    ]);
  });
});

describe("formatSeconds", () => {
  it("formats seconds and minutes", () => {
    expect(formatSeconds(44.6)).toBe("45 dtk");
    expect(formatSeconds(65)).toBe("1 mnt 5 dtk");
  });
});
