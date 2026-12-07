"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { safeNext } from "@/lib/supabase/config";
import { endOtherSessions } from "@/lib/session";

/**
 * Signs the user in from an implicit-flow email link (#access_token=…&refresh_token=…),
 * then continues to `next`. Used by the password reset stopgap; works in any browser.
 */
export function AuthLinkHandler() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    // Take the tokens out of the address bar (and browser history) right away.
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    if (!access_token || !refresh_token) {
      router.replace("/masuk?error=link");
      return;
    }
    const supabase = createClient();
    supabase.auth
      .setSession({ access_token, refresh_token })
      .then(async ({ error }) => {
        if (!error) await endOtherSessions(supabase);
        router.replace(error ? "/masuk?error=link" : next);
        router.refresh();
      });
  }, [next, router]);

  return (
    <p className="flex items-center gap-2 text-sm text-muted">
      <Loader2 className="h-4 w-4 animate-spin" /> Memproses link…
    </p>
  );
}
