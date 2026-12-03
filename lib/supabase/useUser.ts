"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "./client";
import { isSupabaseConfigured } from "./config";

export interface AppUser {
  id: string;
  email: string;
  name: string;
  initials: string;
}

function toAppUser(u: User): AppUser {
  const name = (u.user_metadata?.full_name as string | undefined)?.trim() || u.email?.split("@")[0] || "Peserta";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  return { id: u.id, email: u.email ?? "", name, initials: initials || "P" };
}

/** Current signed-in user. `loading` is true until the session has been read. */
export function useUser() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ? toAppUser(data.user) : null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? toAppUser(session.user) : null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { user, loading };
}
