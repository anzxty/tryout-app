export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** False until .env.local has the Supabase project URL and anon key. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Routes that need a logged-in user. */
export const PROTECTED_PREFIXES = ["/tryout", "/latihan", "/hasil", "/dashboard", "/checkout", "/reset-password", "/admin"];

/** Auth pages a logged-in user is sent away from. */
export const AUTH_PAGES = ["/masuk", "/daftar"];

/** Only allow internal redirect targets, to avoid open redirects. */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
