import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/layout/Logo";
import { Panel } from "@/components/ui/primitives";
import { safeNext } from "@/lib/supabase/config";
import { GateForm } from "./GateForm";

export const metadata: Metadata = { title: "Akses Terbatas | TryoutApp", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ next?: string }> };

/** Pre-launch gate (see lib/site-gate.ts). */
export default async function AksesPage({ searchParams }: Props) {
  const next = safeNext((await searchParams).next, "/");
  if (!process.env.SITE_PASSWORD) redirect(next);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-12">
      <Panel className="w-full max-w-md bg-white p-8 text-center sm:p-10">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="mt-8 text-2xl font-medium sm:text-3xl">Akses terbatas</h1>
        <p className="mt-2 text-sm text-muted">Situs dalam tahap uji coba. Masukkan kata sandi akses untuk melanjutkan.</p>
        <GateForm next={next} />
      </Panel>
    </main>
  );
}
