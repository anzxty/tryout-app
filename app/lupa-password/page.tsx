import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/PasswordForms";

export const metadata: Metadata = { title: "Lupa Password | TryoutApp", robots: { index: false } };

export default function LupaPasswordPage() {
  return (
    <AuthShell title="Lupa password?" subtitle="Masukkan email akun kamu. Kami akan mengirim link untuk membuat password baru.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
