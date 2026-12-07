"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { getPlan, formatRupiah } from "@/data/plans";
import { planIncludes, type PlanId } from "@/lib/plan";
import { activatePlanDemo, usePlan } from "@/lib/usePlan";
import { Card, Panel } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/Button";
import { QrisPanel } from "./QrisPanel";

export function Checkout({ planId }: { planId: Exclude<PlanId, "gratis"> }) {
  const { user, plan: current, loading } = usePlan();
  const [demoMode, setDemoMode] = useState(false);
  const plan = getPlan(planId);

  if (loading || !current || !user) return <div className="min-h-[70vh]" />;

  if (planIncludes(current, planId)) {
    return (
      <main className="container py-20">
        <Panel className="mx-auto max-w-xl p-10 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white">
            <Check className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-3xl font-medium">Paket {getPlan(current).name} sudah aktif</h1>
          <p className="mt-3 text-sm text-muted">Paket {plan.name} sudah termasuk di akun kamu.</p>
          <Link href="/dashboard" className={buttonClass("green", "lg", "mt-8")}>Ke Dashboard</Link>
        </Panel>
      </main>
    );
  }

  const credit = getPlan(current).price;
  const total = plan.price - credit;

  return (
    <main className="container pb-20 pt-6 md:pt-10">
      <Link href="/dashboard#harga" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Kembali ke pilihan paket
      </Link>
      <h1 className="mt-4 text-3xl font-medium sm:text-5xl">Pembayaran</h1>

      {demoMode && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="note">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <p>
          <span className="font-semibold">Mode demo, bukan pembayaran sungguhan.</span> Kode QR di bawah hanya contoh tampilan dan
            tidak bisa dipindai untuk membayar. Tidak ada uang yang ditarik.
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-8">
        {/* Order summary */}
        <Card className="h-fit p-6 sm:p-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Ringkasan pesanan</div>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <div className="text-xl font-semibold">Paket {plan.name}</div>
              <div className="mt-1 text-sm text-muted">Sekali bayar · akses sampai SKD 2026</div>
            </div>
            <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-800">{plan.name}</span>
          </div>
          <ul className="mt-6 space-y-3 border-t border-line pt-6">
            {plan.features.map((f) => (
              <li key={f} className="flex items-start gap-3 text-sm">
                <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {f}
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2 border-t border-line pt-6 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Harga paket</dt><dd>{formatRupiah(plan.price)}</dd></div>
            {credit > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Potongan Paket {getPlan(current).name}</dt>
                <dd className="text-brand-700">− {formatRupiah(credit)}</dd>
              </div>
            )}
            <div className="flex justify-between"><dt className="text-muted">Biaya layanan</dt><dd>Rp 0</dd></div>
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <dt className="font-semibold">Total</dt>
              <dd className="font-display text-2xl font-semibold">{formatRupiah(total)}</dd>
            </div>
          </dl>
          <div className="mt-6 flex items-center gap-2 text-xs text-muted">
            <ShieldCheck className="h-4 w-4 text-brand-600" /> Pembayaran QRIS diproses oleh Midtrans, payment gateway berizin Bank Indonesia.
          </div>
        </Card>

        <QrisPanel
          onModeChange={(mode) => setDemoMode(mode === "demo")}
          total={total}
          item="plan"
          plan={planId}
          onDemoPay={() => activatePlanDemo(user.id, planId)}
          successHref={(order) => `/checkout/sukses?order=${order}`}
        />
      </div>
    </main>
  );
}
