import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { QuestionBankAdmin } from "@/components/admin/QuestionBankAdmin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Bank Soal | TryoutApp", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminSoalPage() {
  // The middleware already requires a login; only admins may see this page.
  // The database checks is_admin() again on every read and write.
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) notFound();

  return (
    <>
      <Navbar variant="app" />
      <QuestionBankAdmin />
    </>
  );
}
