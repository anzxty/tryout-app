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

export function canAccess(userPlan: PlanId, item: { minPlan: PlanId }): boolean {
  return planIncludes(userPlan, item.minPlan);
}
