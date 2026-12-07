import { describe, expect, it } from "vitest";
import { isSessionEnded, sessionEndedUrl } from "./session";

describe("isSessionEnded", () => {
  it("recognises a session ended by a login elsewhere", () => {
    expect(isSessionEnded({ code: "session_not_found", message: "Session from session_id claim in JWT does not exist" })).toBe(true);
    expect(isSessionEnded({ code: "refresh_token_not_found", message: "Invalid Refresh Token" })).toBe(true);
    expect(isSessionEnded({ code: "P0001", message: "session_ended" })).toBe(true);
  });

  it("ignores other errors", () => {
    expect(isSessionEnded(null)).toBe(false);
    expect(isSessionEnded(new TypeError("Failed to fetch"))).toBe(false);
    expect(isSessionEnded({ code: "42501", message: "plan required: lengkap" })).toBe(false);
    expect(isSessionEnded("session_ended")).toBe(false);
  });
});

describe("sessionEndedUrl", () => {
  it("points to the sign-in page with the reason and where to go back", () => {
    expect(sessionEndedUrl("/tryout/skd-1")).toBe("/masuk?alasan=perangkat-lain&next=%2Ftryout%2Fskd-1");
    expect(sessionEndedUrl()).toBe("/masuk?alasan=perangkat-lain");
  });
});
