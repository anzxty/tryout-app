import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/PasswordForms";

export const metadata: Metadata = { title: "Atur Ulang Password | TryoutApp" };

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Buat password baru" subtitle="Gunakan minimal 8 karakter yang mudah kamu ingat.">
      <ResetPasswordForm />
    </AuthShell>
  );
}
