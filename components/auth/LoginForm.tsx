"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured, safeNext } from "@/lib/supabase/config";
import { SESSION_ENDED_REASON, endOtherSessions } from "@/lib/session";
import { Field, FormMessage, PasswordField, authErrorMessage } from "./fields";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const linkError = params.get("error") === "link";
  const endedElsewhere = params.get("alasan") === SESSION_ENDED_REASON;
  const [error, setError] = useState<string | null>(linkError ? "Link sudah kedaluwarsa atau tidak valid. Silakan coba lagi." : null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    });
    if (error) {
      setError(authErrorMessage(error.message));
      setLoading(false);
      return;
    }
    // One device per account: this login signs out the account's other devices.
    await endOtherSessions(supabase);
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
      {params.get("next")?.startsWith("/tryout") && !error && !endedElsewhere && (
        <FormMessage tone="success">Masuk atau daftar dulu untuk mengerjakan tryout gratis.</FormMessage>
      )}
      {endedElsewhere && !error && (
        <FormMessage tone="warning">Akun kamu baru saja masuk di perangkat lain. Silakan masuk kembali.</FormMessage>
      )}
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <Field id="email" name="email" type="email" label="Email" placeholder="nama@email.com" autoComplete="email" required />
      <PasswordField id="password" name="password" label="Password" placeholder="Password kamu" autoComplete="current-password" required />
      <div className="flex justify-end">
        <Link href="/lupa-password" className="text-xs font-semibold text-brand-700 hover:underline">
          Lupa password?
        </Link>
      </div>
      <Button type="submit" variant="dark" size="lg" className="w-full" disabled={loading || !isSupabaseConfigured}>
        {loading ? "Memproses…" : "Masuk"}
      </Button>
      <p className="pt-2 text-center text-sm text-muted">
        Belum punya akun?{" "}
        <Link href={`/daftar?next=${encodeURIComponent(next)}`} className="font-semibold text-brand-700 hover:underline">
          Daftar gratis
        </Link>
      </p>
    </form>
  );
}
