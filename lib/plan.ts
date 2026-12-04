export type PlanId = "gratis" | "persiapan" | "lengkap";

export const PLAN_ORDER: PlanId[] = ["gratis", "persiapan", "lengkap"];

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_ORDER as string[]).includes(value);
}

export function planRank(plan: PlanId): number {
  return PLAN_ORDER.indexOf(plan);
}

/** True when `userPlan` includes everything in `minPlan`. */
export function planIncludes(userPlan: PlanId, minPlan: PlanId): boolean {
  return planRank(userPlan) >= planRank(minPlan);
}

/**
 * The plan card to frame in green: the next plan up from the user's current one.
 * Logged out (null) → Persiapan. On Lengkap there is nothing to upgrade to, so their own plan is framed.
 */
export function highlightedPlan(current: PlanId | null): PlanId {
  if (!current) return "persiapan";
  return PLAN_ORDER[Math.min(planRank(current) + 1, PLAN_ORDER.length - 1)];
}

export function canAccess(userPlan: PlanId, item: { minPlan: PlanId }): boolean {
  return planIncludes(userPlan, item.minPlan);
}
