"use client";

import { useEffect, useState } from "react";
import { createClient } from "./supabase/client";
import { useUser } from "./supabase/useUser";
import { isPlanId, type PlanId } from "./plan";

/**
 * The effective plan comes from Supabase (`my_plan()`: the `user_plans` row, or "lengkap" for admins),
 * so it is the same on every browser. One fetch per user is shared by every component through this small cache.
 */
const cache = new Map<string, Promise<PlanId>>();
const listeners = new Set<(userId: string, plan: PlanId) => void>();

async function fetchPlan(userId: string): Promise<PlanId> {
  const { data, error } = await createClient().rpc("my_plan");
  if (error) {
    cache.delete(userId); // retry on next mount
    throw error;
  }
  return isPlanId(data) ? data : "gratis";
}

function loadPlan(userId: string): Promise<PlanId> {
  let p = cache.get(userId);
  if (!p) {
    p = fetchPlan(userId);
    cache.set(userId, p);
  }
  return p;
}

/** DEMO ONLY: activates a plan after the simulated QRIS payment (database function, upgrade only). */
export async function activatePlanDemo(userId: string, plan: Exclude<PlanId, "gratis">): Promise<PlanId> {
  const { data, error } = await createClient().rpc("demo_activate_plan", { p_plan: plan });
  if (error) throw error;
  const saved: PlanId = isPlanId(data) ? data : plan;
  cache.set(userId, Promise.resolve(saved));
  listeners.forEach((l) => l(userId, saved));
  return saved;
}

/** Reads the plan again after the server changed it (a confirmed payment) and updates every component. */
export async function refreshPlan(userId: string): Promise<PlanId> {
  cache.delete(userId);
  const saved = await loadPlan(userId);
  listeners.forEach((l) => l(userId, saved));
  return saved;
}

/** The signed-in user's plan. `plan` is null while loading or when logged out. */
export function usePlan() {
  const { user, loading } = useUser();
  const userId = user?.id;
  const [plan, setPlan] = useState<PlanId | null>(null);

  useEffect(() => {
    if (!userId) {
      setPlan(null);
      return;
    }
    let active = true;
    loadPlan(userId)
      .then((p) => active && setPlan(p))
      .catch(() => active && setPlan("gratis"));
    const onChange = (id: string, p: PlanId) => id === userId && setPlan(p);
    listeners.add(onChange);
    return () => {
      active = false;
      listeners.delete(onChange);
    };
  }, [userId]);

  return { user, plan, loading: loading || (!!userId && plan === null) };
}
