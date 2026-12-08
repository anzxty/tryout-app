import { describe, expect, it } from "vitest";
import { safeNext } from "./config";

describe("safeNext", () => {
  it("keeps internal paths", () => {
    expect(safeNext("/tryout/skd-1")).toBe("/tryout/skd-1");
    expect(safeNext("/checkout/lengkap?x=1#top")).toBe("/checkout/lengkap?x=1#top");
  });

  it("falls back for empty and external targets", () => {
    expect(safeNext(null)).toBe("/dashboard");
    expect(safeNext("")).toBe("/dashboard");
    expect(safeNext("https://evil.example")).toBe("/dashboard");
    expect(safeNext("//evil.example")).toBe("/dashboard");
    expect(safeNext("evil.example")).toBe("/dashboard");
  });

  it("refuses paths a browser would read as another site", () => {
    expect(safeNext("/\\evil.example")).toBe("/dashboard");
    expect(safeNext("/\t/evil.example")).toBe("/dashboard");
    expect(safeNext("/\n/evil.example")).toBe("/dashboard");
    expect(safeNext("/\r/evil.example")).toBe("/dashboard");
    expect(safeNext("/\u0000/evil.example")).toBe("/dashboard");
    expect(safeNext("/\\/evil.example", "/")).toBe("/");
  });
});
