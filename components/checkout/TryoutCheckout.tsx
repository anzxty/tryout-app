"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, Info, ShieldCheck } from "lucide-react";
import { formatRupiah } from "@/data/plans";
import { EXTRA_TRYOUT_FROM, EXTRA_TRYOUT_PRICE } from "@/data/catalog";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { buyTryoutDemo, getExtraTryouts, type ExtraTryouts } from "@/lib/tryouts";
import { useUser } from "@/lib/supabase/useUser";
import { Card } from "@/components/ui/primitives";
import { QrisPanel } from "./QrisPanel";

const FEATURES = [
  `${EXAM_FORMAT.questionsPerTryout} soal baru (${EXAM_FORMAT.perSubtest.TWK} TWK, ${EXAM_FORMAT.perSubtest.TIU} TIU, ${EXAM_FORMAT.perSubtest.TKP} TKP)`,
  `${EXAM_FORMAT.minutes} menit, format CAT SKD`,
  "Skor per subtes & ambang batas",
  "Pembahasan + cara cepat",
];

/** Checkout for "Beli soal tambahan": one Tryout tambahan slot (Rp 15.000), opened in publish order. */
export function TryoutCheckout() {
  const { user } = useUser();
  const [extras, setExtras] = useState<ExtraTryouts | null>(null);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getExtraTryouts()
      .then((e) => active && setExtras(e))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return <div className="min-h-[70vh]" />;

  // What this purchase opens: the first published Tryout tambahan the user cannot open yet, if any.
  const next = extras && !extras.admin ? extras.tryouts.find((t) => !t.owned) : undefined;

  return (
    <main className="container pb-20 pt-6 md:pt-10">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Kembali ke dashboard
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
        <Card className="h-fit p-6 sm:p-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Ringkasan pesanan</div>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <div className="text-xl font-semibold">Soal tambahan</div>
              <div className="mt-1 text-sm text-muted">1 Tryout SKD baru · sekali bayar · akses sampai SKD 2026</div>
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
          {extras && (
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl bg-surface p-4 text-xs text-muted">
              <Info className="mt-px h-4 w-4 shrink-0 text-brand-600" />
              <p>
                {next ? (
                  <>Pembelian ini membuka <span className="font-semibold text-ink">{next.title}</span>.</>
                ) : (
                  <>
                    Tryout tambahan berikutnya (mulai Tryout SKD #{EXTRA_TRYOUT_FROM}) sedang disiapkan. Aksesnya terbuka otomatis begitu
                    terbit.
                  </>
                )}{" "}
                Tryout tambahan dibuka berurutan, satu tryout per pembelian.
              </p>
            </div>
          )}
          <dl className="mt-6 space-y-2 border-t border-line pt-6 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Harga</dt><dd>{formatRupiah(EXTRA_TRYOUT_PRICE)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Biaya layanan</dt><dd>Rp 0</dd></div>
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <dt className="font-semibold">Total</dt>
              <dd className="font-display text-2xl font-semibold">{formatRupiah(EXTRA_TRYOUT_PRICE)}</dd>
            </div>
          </dl>
          <div className="mt-6 flex items-center gap-2 text-xs text-muted">
            <ShieldCheck className="h-4 w-4 text-brand-600" /> Pembayaran QRIS diproses oleh Midtrans, payment gateway berizin Bank Indonesia.
          </div>
        </Card>

        <QrisPanel
          onModeChange={(mode) => setDemoMode(mode === "demo")}
          total={EXTRA_TRYOUT_PRICE}
          item="tryout_tambahan"
          onDemoPay={() => buyTryoutDemo()}
          successHref={(order) => `/checkout/sukses?order=${order}&item=soal-tambahan`}
        />
      </div>
    </main>
  );
}
