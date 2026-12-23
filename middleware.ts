import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_PAGES,
  PROTECTED_PREFIXES,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  isSupabaseConfigured,
  safeNext,
} from "@/lib/supabase/config";
import { SESSION_ENDED_REASON, isSessionEnded, sessionEndedUrl } from "@/lib/session";
import { SITE_GATE_COOKIE, SITE_GATE_PATH, gateToken, isGatedHost } from "@/lib/site-gate";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const isAuthPage = AUTH_PAGES.includes(pathname);

  const toLogin = () => {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  };

  // Site password gate (pre-launch): only on tryoutapp.id while SITE_PASSWORD is set, before anything else.
  const sitePassword = process.env.SITE_PASSWORD;
  if (sitePassword && isGatedHost(request.headers.get("host")) && pathname !== SITE_GATE_PATH) {
    const token = request.cookies.get(SITE_GATE_COOKIE)?.value;
    if (token !== (await gateToken(sitePassword))) {
      const url = request.nextUrl.clone();
      url.pathname = SITE_GATE_PATH;
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
  }

  // Fail closed: without Supabase keys nobody can reach the tryout.
  if (!isSupabaseConfigured) return isProtected ? toLogin() : NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Refreshes the session cookie when needed; must run before any redirect decision.
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  // This account logged in on another device (one device per account): clear this device's login.
  if (!user && isSessionEnded(error)) {
    await supabase.auth.signOut({ scope: "local" });
    if (isProtected) {
      const redirect = NextResponse.redirect(new URL(sessionEndedUrl(pathname + search), request.url));
      response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
      return redirect;
    }
    return response;
  }

  if (!user && isProtected) return toLogin();

  // Sent here because a newer login took over, while this device's login is still stored: clear it,
  // or the redirect below would send it straight back. The database decides, not the link.
  if (user && isAuthPage && request.nextUrl.searchParams.get("alasan") === SESSION_ENDED_REASON) {
    const { error: ended } = await supabase.rpc("require_active_session");
    if (isSessionEnded(ended)) {
      await supabase.auth.signOut({ scope: "local" });
      return response;
    }
  }

  if (user && isAuthPage) {
    // Already signed in: go where the link was headed (e.g. "Daftar dan coba tryout gratis" → /tryout).
    const target = safeNext(request.nextUrl.searchParams.get("next"));
    return NextResponse.redirect(new URL(target, request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api/midtrans/|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
