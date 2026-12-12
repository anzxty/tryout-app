import { describe, expect, it } from "vitest";
import { isFreeAttemptUsed, tryState } from "./free-try";

describe("tryState", () => {
  it("lets a new user start", () => {
    expect(tryState("gratis", false, false)).toBe("start");
  });

  it("continues an open attempt on every plan", () => {
    expect(tryState("gratis", true, false)).toBe("continue");
    expect(tryState("gratis", true, true)).toBe("continue");
    expect(tryState("lengkap", true, true)).toBe("continue");
  });

  it("uses up the free plan's one attempt once it is finished", () => {
    expect(tryState("gratis", false, true)).toBe("used");
  });

  it("lets paid plans retake", () => {
    expect(tryState("persiapan", false, true)).toBe("start");
    expect(tryState("lengkap", false, true)).toBe("start");
  });
});

describe("isFreeAttemptUsed", () => {
  it("recognises the database's refusal", () => {
    expect(isFreeAttemptUsed({ code: "P0001", message: "free_attempt_used" })).toBe(true);
  });

  it("ignores other errors", () => {
    expect(isFreeAttemptUsed(null)).toBe(false);
    expect(isFreeAttemptUsed({ code: "42501", message: "plan required: persiapan" })).toBe(false);
    expect(isFreeAttemptUsed(new TypeError("Failed to fetch"))).toBe(false);
  });
});
