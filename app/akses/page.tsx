import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Logo } from "@/components/layout/Logo";
import { Panel } from "@/components/ui/primitives";
import { safeNext } from "@/lib/supabase/config";
import { isGatedHost } from "@/lib/site-gate";
import { GateForm } from "./GateForm";

export const metadata: Metadata = { title: "Segera Hadir | TryoutApp", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ next?: string }> };

/** Pre-launch gate (see lib/site-gate.ts). */
export default async function AksesPage({ searchParams }: Props) {
  const next = safeNext((await searchParams).next, "/");
  if (!process.env.SITE_PASSWORD || !isGatedHost((await headers()).get("host"))) redirect(next);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-12">
      <Panel className="w-full max-w-md bg-white p-8 text-center sm:p-10">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="mt-8 text-2xl font-medium sm:text-3xl">Segera hadir</h1>
        <p className="mt-2 text-sm text-muted">TryoutApp sedang disiapkan untuk SKD CPNS 2026. Punya akses awal? Masukkan kata sandi untuk masuk lebih dulu.</p>
        <GateForm next={next} />
      </Panel>
    </main>
  );
}
