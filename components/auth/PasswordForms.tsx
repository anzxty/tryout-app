"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/config";
import { Field, FormMessage, PasswordChecklist, PasswordField, authErrorMessage, isStrongPassword } from "./fields";

export function ForgotPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    setLoading(true);
    setError(null);
    // Stopgap until custom SMTP lets us edit the email template: the implicit flow puts the session
    // in the link itself (#access_token…), so the link works in any browser, not only this one.
    // /auth/callback passes it on to /auth/link, which signs the user in.
    const implicit = createSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { error } = await implicit.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    if (error) return setError(authErrorMessage(error.message));
    setSent(true);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <FormMessage tone="error">{error}</FormMessage>}
      {sent ? (
        <FormMessage tone="success">Jika email terdaftar, link untuk mengatur ulang password sudah dikirim. Cek kotak masuk dan folder spam.</FormMessage>
      ) : (
        <>
          <Field id="email" name="email" type="email" label="Email" placeholder="nama@email.com" autoComplete="email" required />
          <Button type="submit" variant="dark" size="lg" className="w-full" disabled={loading || !isSupabaseConfigured}>
            {loading ? "Mengirim…" : "Kirim Link Reset"}
          </Button>
        </>
      )}
      <p className="pt-2 text-center text-sm text-muted">
        <Link href="/masuk" className="font-semibold text-brand-700 hover:underline">
          Kembali ke halaman masuk
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [value, setValue] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (!isStrongPassword(password)) return setError("Password minimal 8 karakter dan mengandung angka.");
    if (password !== String(form.get("confirm"))) return setError("Konfirmasi password tidak sama.");
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (error) return setError(authErrorMessage(error.message));
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <div>
        <PasswordField
          id="password"
          name="password"
          label="Password baru"
          placeholder="Minimal 8 karakter, ada angka"
          autoComplete="new-password"
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <PasswordChecklist value={value} />
      </div>
      <PasswordField id="confirm" name="confirm" label="Konfirmasi password baru" placeholder="Ulangi password" autoComplete="new-password" required />
      <Button type="submit" variant="green" size="lg" className="w-full" disabled={loading || !isSupabaseConfigured}>
        {loading ? "Menyimpan…" : "Simpan Password"}
      </Button>
    </form>
  );
}
