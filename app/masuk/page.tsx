import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Masuk | TryoutApp", robots: { index: false } };

export default function MasukPage() {
  return (
    <AuthShell title="Selamat datang kembali" subtitle="Masuk untuk melanjutkan latihan SKD kamu.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
