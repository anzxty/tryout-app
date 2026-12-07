/**
 * Pre-launch site gate: while SITE_PASSWORD is set (Vercel Production), every page on tryoutapp.id first
 * asks for that shared password (/akses). Other hosts (the vercel.app address, previews, localhost) stay open.
 * Unset it to open the site.
 */

import { SITE_URL } from "@/lib/site";

export const SITE_GATE_COOKIE = "site_access";
export const SITE_GATE_PATH = "/akses";
/** How long a browser stays unlocked. */
export const SITE_GATE_MAX_AGE = 60 * 60 * 24 * 30;

const GATED_HOST = new URL(SITE_URL).hostname;

/** Whether a request's Host header is the public domain the gate covers (tryoutapp.id and www.). */
export function isGatedHost(host: string | null | undefined): boolean {
  const name = (host ?? "").trim().toLowerCase().replace(/:\d+$/, "");
  return name === GATED_HOST || name === `www.${GATED_HOST}`;
}

/** The cookie value for a password: a SHA-256 hash, so the password itself is never stored in the browser. */
export async function gateToken(password: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`tryoutapp-gate:${password}`));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
