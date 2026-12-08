export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** False until .env.local has the Supabase project URL and anon key. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Routes that need a logged-in user. */
export const PROTECTED_PREFIXES = ["/tryout", "/latihan", "/hasil", "/dashboard", "/checkout", "/reset-password", "/admin"];

/** Auth pages a logged-in user is sent away from. */
export const AUTH_PAGES = ["/masuk", "/daftar"];

/**
 * Only allow internal redirect targets, to avoid open redirects. A path must start with one "/" and
 * contain no backslash or control character: browsers read "/\evil.com" and "/<tab>/evil.com" as "//evil.com".
 */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(next)) return fallback;
  return next;
}
