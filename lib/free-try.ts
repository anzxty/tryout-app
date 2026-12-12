import type { PlanId } from "./plan";

/** The tryout the free plan includes, once. */
export const FREE_TRYOUT_ID = "skd-1";

/**
 * Where a user stands with a tryout:
 * - "start": no attempt yet (or a paid plan, which can always start again)
 * - "continue": an attempt is open; it is continued, never restarted
 * - "used": free plan, and its one attempt is finished
 * The database enforces the same rule (attempts_set_clock refuses with "free_attempt_used").
 */
export type TryState = "start" | "continue" | "used";

export function tryState(plan: PlanId, hasOpenAttempt: boolean, hasFinishedAttempt: boolean): TryState {
  if (hasOpenAttempt) return "continue";
  if (plan === "gratis" && hasFinishedAttempt) return "used";
  return "start";
}

/** True for the database's refusal of a second free attempt. */
export function isFreeAttemptUsed(error: unknown): boolean {
  return !!error && typeof error === "object" && "message" in error && String((error as { message: unknown }).message).includes("free_attempt_used");
}
