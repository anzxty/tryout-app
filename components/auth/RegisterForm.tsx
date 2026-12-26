"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured, safeNext } from "@/lib/supabase/config";
import { track } from "@/lib/analytics";
import { LegalLink } from "@/components/legal/LegalModal";
import { Field, FormMessage, PasswordChecklist, PasswordField, authErrorMessage, isStrongPassword } from "./fields";

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"), "/tryout");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const fullName = String(form.get("fullName")).trim();
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const confirm = String(form.get("confirm"));

    if (fullName.length < 2) return setError("Isi nama lengkap kamu.");
    if (!isStrongPassword(password)) return setError("Password minimal 8 karakter dan mengandung angka.");
    if (password !== confirm) return setError("Konfirmasi password tidak sama.");
    if (!form.get("terms")) return setError("Setujui syarat & ketentuan untuk melanjutkan.");

    setLoading(true);
    setError(null);
    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setLoading(false);
    if (error) return setError(authErrorMessage(error.message));

    // Supabase returns a user with no identities when the email is already registered.
    if (data.user && data.user.identities?.length === 0) return setError("Email ini sudah terdaftar. Silakan masuk.");

    track("sign_up", { method: "email" });

    // Email confirmation turned off in Supabase → already signed in.
    if (data.session) {
      router.replace(next);
      router.refresh();
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="rounded-3xl bg-surface p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white">
          <MailCheck className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-2xl font-medium">Cek email kamu</h2>
        <p className="mt-2 text-sm text-muted">
          Kami mengirim link verifikasi ke <span className="font-semibold text-ink">{sentTo}</span>. Klik link tersebut untuk mengaktifkan akun dan langsung mulai tryout.
        </p>
        <p className="mt-6 text-xs text-muted">
          Tidak ada email? Cek folder spam, atau{" "}
          <button onClick={() => setSentTo(null)} className="font-semibold text-brand-700 hover:underline">
            daftar ulang
          </button>
          .
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <Field id="fullName" name="fullName" label="Nama lengkap" placeholder="Nama lengkap" autoComplete="name" required />
      <Field id="email" name="email" type="email" label="Email" placeholder="nama@email.com" autoComplete="email" required />
      <div>
        <PasswordField
          id="password"
          name="password"
          label="Password"
          placeholder="Minimal 8 karakter, ada angka"
          autoComplete="new-password"
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <PasswordChecklist value={password} />
      </div>
      <PasswordField id="confirm" name="confirm" label="Konfirmasi password" placeholder="Ulangi password" autoComplete="new-password" required />
      <label className="flex items-center gap-3 text-xs text-muted">
        <input type="checkbox" name="terms" className="h-4 w-4 shrink-0 rounded accent-brand-600" />
        <span>
          Saya setuju dengan <LegalLink doc="syarat">syarat & ketentuan</LegalLink> serta{" "}
          <LegalLink doc="privasi">kebijakan privasi</LegalLink> TryoutApp.
        </span>
      </label>
      <Button type="submit" variant="green" size="lg" className="w-full" disabled={loading || !isSupabaseConfigured}>
        {loading ? "Memproses…" : "Buat Akun"}
      </Button>
      <p className="pt-2 text-center text-sm text-muted">
        Sudah punya akun?{" "}
        <Link href={`/masuk?next=${encodeURIComponent(next)}`} className="font-semibold text-brand-700 hover:underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}
