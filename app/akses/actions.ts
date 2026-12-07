"use server";

import { timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/supabase/config";
import { SITE_GATE_COOKIE, SITE_GATE_MAX_AGE, gateToken, isGatedHost } from "@/lib/site-gate";

export type UnlockState = { error?: string } | null;

/** Checks the site password and, if right, unlocks this browser and goes on to `next`. */
export async function unlock(_: UnlockState, form: FormData): Promise<UnlockState> {
  const password = process.env.SITE_PASSWORD ?? "";
  const next = safeNext(String(form.get("next") ?? ""), "/");
  if (!password || !isGatedHost((await headers()).get("host"))) redirect(next);

  // Compare hashes of equal length in constant time.
  const [given, expected] = await Promise.all([gateToken(String(form.get("password") ?? "")), gateToken(password)]);
  if (!timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    await new Promise((r) => setTimeout(r, 1000)); // slows down guessing
    return { error: "Kata sandi salah." };
  }

  (await cookies()).set(SITE_GATE_COOKIE, expected, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SITE_GATE_MAX_AGE,
  });
  redirect(next);
}
