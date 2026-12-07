import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/supabase/config";
import { endOtherSessions } from "@/lib/session";

const OTP_TYPES: EmailOtpType[] = ["recovery", "signup", "invite", "magiclink", "email_change", "email"];

/**
 * Email links (sign-up confirmation, password reset) land here.
 * - `token_hash` + `type`: works in any browser/device. The Supabase email templates link here as
 *   `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery`.
 * - `code` (Supabase's default links): only works in the browser that requested the email,
 *   because it needs the PKCE secret stored there.
 * - neither: an implicit-flow link (password reset stopgap) with the session in the #fragment.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await createClient();
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      await endOtherSessions(supabase);
      return NextResponse.redirect(`${origin}${next}`);
    }
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await endOtherSessions(supabase);
      return NextResponse.redirect(`${origin}${next}`);
    }
  } else if (!searchParams.has("error")) {
    // Implicit-flow links carry the session in the #fragment, which never reaches the server.
    // A redirect without its own fragment keeps the original one, so /auth/link can read it.
    return NextResponse.redirect(`${origin}/auth/link?next=${encodeURIComponent(next)}`);
  }
  return NextResponse.redirect(`${origin}/masuk?error=link`);
}
