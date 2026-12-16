import { describe, expect, it } from "vitest";
import { timeLeft } from "./countdown";

describe("timeLeft", () => {
  const deadline = Date.parse("2026-12-21T23:59:00+07:00");
  it("splits the time left into days, hours, minutes and seconds", () => {
    const now = deadline - ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000;
    expect(timeLeft(deadline, now)).toEqual({ total: 183845, days: 2, hours: 3, minutes: 4, seconds: 5 });
  });
  it("is zero once the deadline has passed", () => {
    expect(timeLeft(deadline, deadline + 1000)).toEqual({ total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
  it("reads the deadline as WIB (UTC+7)", () => {
    expect(new Date(deadline).toISOString()).toBe("2026-12-21T16:59:00.000Z");
  });
});
