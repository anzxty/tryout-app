import { describe, expect, it } from "vitest";
import { gateToken, isGatedHost } from "./site-gate";

describe("gateToken", () => {
  it("is stable per password and differs between passwords", async () => {
    expect(await gateToken("rahasia")).toBe(await gateToken("rahasia"));
    expect(await gateToken("rahasia")).not.toBe(await gateToken("rahasia!"));
  });

  it("is a hash, never the password itself", async () => {
    const token = await gateToken("rahasia");
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(token).not.toContain("rahasia");
  });
});

describe("isGatedHost", () => {
  it("covers only tryoutapp.id and www.tryoutapp.id", () => {
    for (const host of ["tryoutapp.id", "www.tryoutapp.id", "TryoutApp.id:443"]) expect(isGatedHost(host)).toBe(true);
    for (const host of ["tryout-app-roan.vercel.app", "localhost:3000", null, "", "tryoutapp.id.evil.com", "eviltryoutapp.id"])
      expect(isGatedHost(host)).toBe(false);
  });
});
