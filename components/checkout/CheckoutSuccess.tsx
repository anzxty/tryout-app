"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Check, Clock, Layers } from "lucide-react";
import { EXAM_FORMAT_LABEL } from "@/lib/exam-format";
import { getExtraTryouts, tryoutHref, type ExtraTryout } from "@/lib/tryouts";
import { getPlan } from "@/data/plans";
import { usePlan } from "@/lib/usePlan";
import { Panel } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/Button";

export function CheckoutSuccess({ tryoutId }: { tryoutId?: string }) {
  if (tryoutId) return <TryoutBought tryoutId={tryoutId} />;
  return <PlanActivated />;
}

/** After buying one Tryout tambahan. */
function TryoutBought({ tryoutId }: { tryoutId: string }) {
  const { user } = usePlan();
  const [tryout, setTryout] = useState<ExtraTryout | null | undefined>(undefined);
  useEffect(() => {
    if (!user) return;
    let active = true;
    getExtraTryouts()
      .then((list) => active && setTryout(list.find((t) => t.id === tryoutId && t.owned) ?? null))
      .catch(() => active && setTryout(null));
    return () => {
      active = false;
    };
  }, [user, tryoutId]);

  if (tryout === undefined) return <div className="min-h-[70vh]" />;
  if (!tryout) {
    return (
      <main className="container py-20">
        <Panel className="mx-auto max-w-xl p-10 text-center">
          <h1 className="text-3xl font-medium">Pembelian tidak ditemukan</h1>
          <p className="mt-3 text-sm text-muted">Tryout ini belum ada di akunmu. Coba beli lagi dari daftar soal tambahan.</p>
          <Link href="/dashboard/beli-soal" className={buttonClass("green", "lg", "mt-8")}>Lihat soal tambahan</Link>
        </Panel>
      </main>
    );
  }

  return (
    <main className="container py-14 md:py-20">
      <Panel className="mx-auto max-w-xl p-8 text-center sm:p-12">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-600 text-white shadow-float">
          <Check className="h-8 w-8" strokeWidth={3} />
        </span>
        <div className="mt-6 text-xs font-semibold uppercase tracking-wider text-brand-700">Pembayaran berhasil (demo)</div>
        <h1 className="mt-2 text-3xl font-medium sm:text-4xl">{tryout.title} terbuka</h1>
        <p className="mt-3 text-sm text-muted">Tryout ini sekarang ada di dashboard kamu. Selamat berlatih!</p>
        <div className="mx-auto mt-8 flex max-w-sm items-center gap-3 rounded-2xl bg-white p-4 text-left text-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <Clock className="h-4 w-4" />
          </span>
          {EXAM_FORMAT_LABEL}, lengkap dengan pembahasan + cara cepat
        </div>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href={tryoutHref(tryout.id)} className={buttonClass("green", "lg")}>Mulai tryout</Link>
          <Link href="/dashboard" className={buttonClass("outline", "lg")}>Ke Dashboard</Link>
        </div>
      </Panel>
    </main>
  );
}

function PlanActivated() {
  const { plan: current, loading } = usePlan();
  if (loading || !current) return <div className="min-h-[70vh]" />;

  if (current === "gratis") {
    return (
      <main className="container py-20">
        <Panel className="mx-auto max-w-xl p-10 text-center">
          <h1 className="text-3xl font-medium">Belum ada paket aktif</h1>
          <p className="mt-3 text-sm text-muted">Pilih paket untuk membuka tryout tambahan.</p>
          <Link href="/dashboard#harga" className={buttonClass("green", "lg", "mt-8")}>Lihat Paket</Link>
        </Panel>
      </main>
    );
  }

  const plan = getPlan(current);
  const unlocked = [
    { icon: Layers, text: `Tryout SKD #1 – #${plan.tryouts} (${plan.tryouts - 1} tryout tambahan)` },
    ...(plan.hasLatihan ? [{ icon: BookOpen, text: "Latihan per kategori TWK, TIU, TKP" }] : []),
  ];

  return (
    <main className="container py-14 md:py-20">
      <Panel className="mx-auto max-w-xl p-8 text-center sm:p-12">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-600 text-white shadow-float">
          <Check className="h-8 w-8" strokeWidth={3} />
        </span>
        <div className="mt-6 text-xs font-semibold uppercase tracking-wider text-brand-700">Pembayaran berhasil (demo)</div>
        <h1 className="mt-2 text-3xl font-medium sm:text-4xl">Paket {plan.name} aktif</h1>
        <p className="mt-3 text-sm text-muted">Akses berlaku sampai SKD 2026. Selamat berlatih!</p>
        <ul className="mx-auto mt-8 max-w-sm space-y-3 text-left">
          {unlocked.map((u) => (
            <li key={u.text} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                <u.icon className="h-4 w-4" />
              </span>
              {u.text}
            </li>
          ))}
        </ul>
        <Link href="/dashboard" className={buttonClass("green", "lg", "mt-9")}>
          Ke Dashboard
        </Link>
      </Panel>
    </main>
  );
}
