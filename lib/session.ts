import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * One device per account: the newest login wins (admins exempt, see migration 0013).
 * After every sign-in we end the account's other sessions; those devices are signed out on their
 * next request and sent to the sign-in page with a message.
 */

/** `?alasan=` value the sign-in page shows "masuk di perangkat lain" for. */
export const SESSION_ENDED_REASON = "perangkat-lain";

/** Sign-in URL for a device whose session was ended by a login elsewhere. */
export function sessionEndedUrl(next?: string): string {
  const query = new URLSearchParams({ alasan: SESSION_ENDED_REASON });
  if (next && next !== "/") query.set("next", next);
  return `/masuk?${query.toString()}`;
}

/** Ends the signed-in account's other sessions. Never throws: the sign-in itself already succeeded. */
export async function endOtherSessions(client: SupabaseClient): Promise<void> {
  try {
    await client.rpc("end_other_sessions");
  } catch {
    // Network hiccup: the old devices stay signed in until the next login. Not worth failing the login.
  }
}

/** If the error means this device's session was ended, leaves for the sign-in page and returns true. */
export function leaveIfSessionEnded(e: unknown): boolean {
  if (!isSessionEnded(e)) return false;
  window.location.assign(sessionEndedUrl(window.location.pathname));
  return true;
}

/** Whether an error means this device's session was ended (by a login elsewhere). */
export function isSessionEnded(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  if (code === "session_not_found" || code === "refresh_token_not_found") return true;
  return typeof message === "string" && message.includes("session_ended");
}
