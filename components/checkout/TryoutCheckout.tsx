"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { formatRupiah } from "@/data/plans";
import { EXTRA_TRYOUT_PRICE } from "@/data/catalog";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { buyTryoutDemo, getExtraTryouts, tryoutHref, type ExtraTryout } from "@/lib/tryouts";
import { useUser } from "@/lib/supabase/useUser";
import { Card, Panel } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/Button";
import { QrisPanel } from "./Checkout";

const FEATURES = [
  `${EXAM_FORMAT.questionsPerTryout} soal baru (${EXAM_FORMAT.perSubtest.TWK} TWK, ${EXAM_FORMAT.perSubtest.TIU} TIU, ${EXAM_FORMAT.perSubtest.TKP} TKP)`,
  `${EXAM_FORMAT.minutes} menit, format CAT SKD`,
  "Skor per subtes & ambang batas",
  "Pembahasan + cara cepat",
];

/** Checkout for one Tryout tambahan (#14 and up), Rp 15.000. */
export function TryoutCheckout({ tryoutId }: { tryoutId: string }) {
  const { user } = useUser();
  const [tryout, setTryout] = useState<ExtraTryout | null | undefined>(undefined);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getExtraTryouts()
      .then((list) => active && setTryout(list.find((t) => t.id === tryoutId) ?? null))
      .catch(() => active && setTryout(null));
    return () => {
      active = false;
    };
  }, [user, tryoutId]);

  if (!user || tryout === undefined) return <div className="min-h-[70vh]" />;

  if (!tryout || tryout.owned) {
    return (
      <main className="container py-20">
        <Panel className="mx-auto max-w-xl p-10 text-center">
          {tryout && (
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white">
              <Check className="h-7 w-7" />
            </span>
          )}
          <h1 className="mt-5 text-3xl font-medium">{tryout ? `${tryout.title} sudah kamu miliki` : "Tryout tidak tersedia"}</h1>
          <p className="mt-3 text-sm text-muted">
            {tryout ? "Kamu bisa langsung mengerjakannya." : "Tryout tambahan ini belum dijual. Lihat tryout tambahan lain yang tersedia."}
          </p>
          <Link href={tryout ? tryoutHref(tryout.id) : "/dashboard/beli-soal"} className={buttonClass("green", "lg", "mt-8")}>
            {tryout ? "Mulai tryout" : "Lihat tryout tambahan"}
          </Link>
        </Panel>
      </main>
    );
  }

  return (
    <main className="container pb-20 pt-6 md:pt-10">
      <Link href="/dashboard/beli-soal" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Kembali ke soal tambahan
      </Link>
      <h1 className="mt-4 text-3xl font-medium sm:text-5xl">Pembayaran</h1>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="note">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <p>
          <span className="font-semibold">Mode demo, bukan pembayaran sungguhan.</span> Kode QR di bawah hanya contoh tampilan dan
          tidak bisa dipindai untuk membayar. Tidak ada uang yang ditarik.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-8">
        <Card className="h-fit p-6 sm:p-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Ringkasan pesanan</div>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <div className="text-xl font-semibold">{tryout.title}</div>
              <div className="mt-1 text-sm text-muted">Tryout tambahan · sekali bayar · akses sampai SKD 2026</div>
            </div>
            <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-800">Satuan</span>
          </div>
          <ul className="mt-6 space-y-3 border-t border-line pt-6">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-3 text-sm">
                <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {f}
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2 border-t border-line pt-6 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Harga</dt><dd>{formatRupiah(EXTRA_TRYOUT_PRICE)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Biaya layanan</dt><dd>Rp 0</dd></div>
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <dt className="font-semibold">Total</dt>
              <dd className="font-display text-2xl font-semibold">{formatRupiah(EXTRA_TRYOUT_PRICE)}</dd>
            </div>
          </dl>
          <div className="mt-6 flex items-center gap-2 text-xs text-muted">
            <ShieldCheck className="h-4 w-4 text-brand-600" /> Pembayaran akan diproses oleh payment gateway resmi (versi berikutnya).
          </div>
        </Card>

        <QrisPanel
          total={EXTRA_TRYOUT_PRICE}
          onPay={() => buyTryoutDemo(tryout.id)}
          successHref={(order) => `/checkout/sukses?order=${order}&tryout=${tryout.id}`}
        />
      </div>
    </main>
  );
}
