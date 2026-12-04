import { describe, expect, it } from "vitest";
import { canAccess, highlightedPlan, isPlanId } from "./plan";
import { latihan, tryouts } from "@/data/catalog";
import { PLANS } from "@/data/plans";

const open = (plan: Parameters<typeof canAccess>[0]) => tryouts.filter((t) => canAccess(plan, t)).map((t) => t.title);

describe("plan access", () => {
  it("free plan opens Tryout SKD #1 only", () => {
    expect(open("gratis")).toEqual(["Tryout SKD #1"]);
    expect(latihan.some((l) => canAccess("gratis", l))).toBe(false);
  });

  it("Persiapan opens #1–#6 but no latihan", () => {
    expect(open("persiapan")).toEqual(["#1", "#2", "#3", "#4", "#5", "#6"].map((n) => `Tryout SKD ${n}`));
    expect(latihan.some((l) => canAccess("persiapan", l))).toBe(false);
  });

  it("Lengkap opens all 13 tryouts and every latihan", () => {
    expect(open("lengkap")).toHaveLength(13);
    expect(latihan.every((l) => canAccess("lengkap", l))).toBe(true);
  });

  it("plan tryout counts match the catalog", () => {
    for (const p of PLANS) expect(open(p.id)).toHaveLength(p.tryouts);
  });

  it("frames the next plan up (own plan on Lengkap)", () => {
    expect(highlightedPlan(null)).toBe("persiapan");
    expect(highlightedPlan("gratis")).toBe("persiapan");
    expect(highlightedPlan("persiapan")).toBe("lengkap");
    expect(highlightedPlan("lengkap")).toBe("lengkap");
  });

  it("rejects unknown plan ids", () => {
    expect(isPlanId("lengkap")).toBe(true);
    expect(isPlanId("premium")).toBe(false);
    expect(isPlanId(null)).toBe(false);
  });
});
