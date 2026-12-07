"use client";

import { CheckCircle2, Circle, Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import clsx from "clsx";

const inputClass =
  "h-12 w-full rounded-full border border-line bg-white px-5 text-sm text-ink outline-none transition-colors placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100";

export function Field({ label, id, className, ...props }: ComponentProps<"input"> & { label: string; id: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-ink">
        {label}
      </label>
      <input id={id} className={inputClass} {...props} />
    </div>
  );
}

export function PasswordField({ label, id, ...props }: ComponentProps<"input"> & { label: string; id: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input id={id} type={show ? "text" : "password"} className={clsx(inputClass, "pr-12")} {...props} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface"
          aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export function FormMessage({ tone, children }: { tone: "error" | "success" | "warning"; children: React.ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={clsx(
        "rounded-2xl p-4 text-sm",
        tone === "error" ? "bg-red-50 text-red-700" : tone === "warning" ? "bg-amber-50 text-amber-800" : "bg-brand-50 text-brand-800",
      )}
    >
      {children}
    </div>
  );
}

export const PASSWORD_RULES = [
  { id: "length", label: "Minimal 8 karakter", test: (p: string) => p.length >= 8 },
  { id: "number", label: "Mengandung angka", test: (p: string) => /\d/.test(p) },
];

export function isStrongPassword(p: string) {
  return PASSWORD_RULES.every((r) => r.test(p));
}

/** Live checklist under a password field: grey until each rule is met, then green. */
export function PasswordChecklist({ value }: { value: string }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 px-2" aria-live="polite">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(value);
        return (
          <li key={r.id} className={clsx("flex items-center gap-1.5 text-xs transition-colors", ok ? "text-brand-700" : "text-muted")}>
            {ok ? <CheckCircle2 className="h-4 w-4 fill-brand-600 text-white" /> : <Circle className="h-4 w-4 text-slate-300" />}
            {r.label}
            <span className="sr-only">{ok ? "(terpenuhi)" : "(belum terpenuhi)"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Supabase auth errors → Indonesian messages. */
export function authErrorMessage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email atau password salah.";
  if (m.includes("email not confirmed")) return "Email belum diverifikasi. Cek kotak masuk email kamu.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Email ini sudah terdaftar. Silakan masuk.";
  if (m.includes("password should be at least")) return "Password minimal 8 karakter.";
  if (m.includes("rate limit") || m.includes("too many")) return "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.";
  if (m.includes("same as the old") || m.includes("different from the old")) return "Password baru harus berbeda dari yang lama.";
  if (m.includes("invalid email") || m.includes("unable to validate email")) return "Format email tidak valid.";
  if (m.includes("email address") && m.includes("invalid"))
    return "Email ini tidak bisa menerima email verifikasi. Gunakan alamat email lain yang aktif.";
  if (m.includes("error sending") && m.includes("email")) return "Gagal mengirim email verifikasi. Coba lagi nanti.";
  return "Terjadi kesalahan. Coba lagi.";
}
