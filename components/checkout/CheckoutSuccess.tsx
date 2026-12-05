"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Check, Clock, Layers } from "lucide-react";
import { EXAM_FORMAT_LABEL } from "@/lib/exam-format";
import { getExtraTryouts, tryoutHref, type ExtraTryouts } from "@/lib/tryouts";
import { getPlan } from "@/data/plans";
import { usePlan } from "@/lib/usePlan";
import { Panel } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/Button";

export function CheckoutSuccess({ extra }: { extra?: boolean }) {
  if (extra) return <ExtraBought />;
  return <PlanActivated />;
}

/** After "Beli soal tambahan": shows the Tryout tambahan the new slot opened, or that it opens once published. */
function ExtraBought() {
  const { user } = usePlan();
  const [extras, setExtras] = useState<ExtraTryouts | null | undefined>(undefined);
  useEffect(() => {
    if (!user) return;
    let active = true;
    getExtraTryouts()
      .then((e) => active && setExtras(e))
      .catch(() => active && setExtras(null));
    return () => {
      active = false;
    };
  }, [user]);

  if (extras === undefined) return <div className="min-h-[70vh]" />;
  // Slot n opens the n-th published Tryout tambahan; the newest slot is the one just bought.
  const opened = extras && extras.slots > 0 ? extras.tryouts[extras.slots - 1] : undefined;

  return (
    <main className="container py-14 md:py-20">
      <Panel className="mx-auto max-w-xl p-8 text-center sm:p-12">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-600 text-white shadow-float">
          <Check className="h-8 w-8" strokeWidth={3} />
        </span>
        <div className="mt-6 text-xs font-semibold uppercase tracking-wider text-brand-700">Pembayaran berhasil (demo)</div>
        <h1 className="mt-2 text-3xl font-medium sm:text-4xl">{opened ? `${opened.title} terbuka` : "Soal tambahan sudah dibayar"}</h1>
        <p className="mt-3 text-sm text-muted">
          {opened
            ? "Tryout ini sekarang ada di dashboard kamu. Selamat berlatih!"
            : `Tryout tambahan berikutnya sedang disiapkan dan akan terbuka otomatis di dashboard begitu terbit.${
                extras && extras.pending > 1 ? ` Kamu punya ${extras.pending} tryout tambahan yang menunggu.` : ""
              }`}
        </p>
        <div className="mx-auto mt-8 flex max-w-sm items-center gap-3 rounded-2xl bg-white p-4 text-left text-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <Clock className="h-4 w-4" />
          </span>
          {EXAM_FORMAT_LABEL}, lengkap dengan pembahasan + cara cepat
        </div>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          {opened && <Link href={tryoutHref(opened.id)} className={buttonClass("green", "lg")}>Mulai tryout</Link>}
          <Link href="/dashboard" className={buttonClass(opened ? "outline" : "green", "lg")}>Ke Dashboard</Link>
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
