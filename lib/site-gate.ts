/**
 * Pre-launch site gate: while SITE_PASSWORD is set (Vercel Production), every page first asks for that
 * shared password (/akses). Unset it to open the site. Not set in .env.local, so localhost stays open.
 */

export const SITE_GATE_COOKIE = "site_access";
export const SITE_GATE_PATH = "/akses";
/** How long a browser stays unlocked. */
export const SITE_GATE_MAX_AGE = 60 * 60 * 24 * 30;

/** The cookie value for a password: a SHA-256 hash, so the password itself is never stored in the browser. */
export async function gateToken(password: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`tryoutapp-gate:${password}`));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
