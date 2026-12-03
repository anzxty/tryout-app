import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Daftar | TryoutApp" };

export default function DaftarPage() {
  return (
    <AuthShell title="Buat akun gratis" subtitle="Daftar sekali, lalu kerjakan tryout gratis dan simpan riwayat skormu.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
