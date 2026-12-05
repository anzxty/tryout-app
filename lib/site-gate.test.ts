import { describe, expect, it } from "vitest";
import { gateToken } from "./site-gate";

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
