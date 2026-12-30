import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Daftar Tryout SKD CPNS Gratis | TryoutApp",
  description: "Buat akun TryoutApp gratis, kerjakan Tryout SKD #1 (110 soal), dan simpan riwayat skor TWK, TIU, dan TKP kamu.",
  path: "/daftar",
});

export default function DaftarPage() {
  return (
    <AuthShell title="Buat akun gratis" subtitle="Daftar sekali, lalu kerjakan tryout gratis dan simpan riwayat skormu.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
