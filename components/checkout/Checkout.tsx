"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, Clock, Download, Loader2, RefreshCw, ScanLine, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { getPlan, formatRupiah } from "@/data/plans";
import { planIncludes, type PlanId } from "@/lib/plan";
import { activatePlanDemo, usePlan } from "@/lib/usePlan";
import { formatClock } from "@/lib/format";
import { Card, Panel } from "@/components/ui/primitives";
import { Button, buttonClass } from "@/components/ui/Button";
import { DemoQr } from "./DemoQr";

const VALID_MINUTES = 15;

function newOrder() {
  return { id: `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, deadline: Date.now() + VALID_MINUTES * 60_000 };
}

export function Checkout({ planId }: { planId: Exclude<PlanId, "gratis"> }) {
  const { user, plan: current, loading } = usePlan();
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

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="note">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <p>
          <span className="font-semibold">Mode demo, bukan pembayaran sungguhan.</span> Kode QR di bawah hanya contoh tampilan dan
          tidak bisa dipindai untuk membayar. Tidak ada uang yang ditarik.
        </p>
      </div>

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
            <ShieldCheck className="h-4 w-4 text-brand-600" /> Pembayaran akan diproses oleh payment gateway resmi (versi berikutnya).
          </div>
        </Card>

        <QrisPanel total={total} onPay={() => activatePlanDemo(user.id, planId)} successHref={(order) => `/checkout/sukses?order=${order}`} />
      </div>
    </main>
  );
}

/** Demo QRIS payment: QR with a 15-minute order, and the button that simulates a successful payment. */
export function QrisPanel({
  total,
  onPay,
  successHref,
}: {
  total: number;
  /** Activates what was bought (demo). */
  onPay: () => Promise<unknown>;
  successHref: (orderId: string) => string;
}) {
  const router = useRouter();
  const [order, setOrder] = useState<{ id: string; deadline: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOrder(newOrder()), []);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!order) return <div className="min-h-96 rounded-3xl bg-surface" />;
  const remaining = Math.max(0, Math.round((order.deadline - now) / 1000));
  const expired = remaining === 0;

  /** Saves the QR as a PNG (with a white margin) so it can be opened from a banking app's gallery. */
  function downloadQr() {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const size = 720;
      const pad = 48;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
      URL.revokeObjectURL(url);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `tryoutapp-qris-demo-${order!.id}.png`;
      a.click();
    };
    img.src = url;
  }

  async function simulatePaid() {
    setPaying(true);
    setPayError(null);
    try {
      await Promise.all([onPay(), new Promise((r) => setTimeout(r, 800))]);
      router.push(successHref(order!.id));
    } catch {
      setPaying(false);
      setPayError("Pembayaran gagal diproses. Periksa koneksi lalu coba lagi.");
    }
  }


  return (
    <Panel className="p-6 sm:p-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xl font-semibold">Bayar dengan QRIS</div>
          <div className="mt-0.5 text-xs text-muted">No. pesanan {order.id}</div>
        </div>
        <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${expired ? "bg-red-100 text-red-700" : "bg-ink text-white"}`}>
          <Clock className="h-3.5 w-3.5" /> {expired ? "Kedaluwarsa" : formatClock(remaining)}
        </span>
      </div>

      <div className="mx-auto mt-6 max-w-xs rounded-3xl bg-white p-5 shadow-soft">
        <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
          <span>TryoutApp (Demo)</span>
          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">CONTOH</span>
        </div>
        <div ref={qrRef} className="relative mt-3">
          <DemoQr seed={order.id} className={`aspect-square w-full ${expired ? "opacity-20" : ""}`} />
          {expired && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Button variant="dark" size="sm" onClick={() => { setOrder(newOrder()); setNow(Date.now()); }}>
                <RefreshCw className="h-3.5 w-3.5" /> Buat kode baru
              </Button>
            </div>
          )}
        </div>
        <div className="mt-4 text-center">
          <div className="text-[11px] text-muted">Total pembayaran</div>
          <div className="font-display text-2xl font-semibold">{formatRupiah(total)}</div>
        </div>
      </div>
      <div className="mt-4 flex justify-center">
        <Button variant="outline" size="sm" onClick={downloadQr} disabled={expired}>
          <Download className="h-3.5 w-3.5" /> Unduh kode QR
        </Button>
      </div>

      <ol className="mt-7 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Smartphone, text: "Buka aplikasi bank atau e-wallet" },
          { icon: ScanLine, text: "Pindai kode QRIS" },
          { icon: Wallet, text: "Cek nominal lalu bayar" },
        ].map((s, i) => (
          <li key={s.text} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-xs sm:flex-col sm:items-start">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <s.icon className="h-4 w-4" />
            </span>
            <span><span className="font-semibold">{i + 1}.</span> {s.text}</span>
          </li>
        ))}
      </ol>

      {/* Batalkan left, main CTA right; on mobile the CTA stacks on top. */}
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
        <Link href="/dashboard" className={buttonClass("outline", "lg")}>
          Batalkan
        </Link>
        <Button variant="green" size="lg" className="sm:flex-1" onClick={simulatePaid} disabled={paying || expired}>
          {paying ? <><Loader2 className="h-4 w-4 animate-spin" /> Memproses…</> : "Simulasikan pembayaran berhasil"}
        </Button>
      </div>
      {payError && <p role="alert" className="mt-3 text-center text-sm text-red-600">{payError}</p>}
      <p className="mt-3 text-center text-[11px] text-muted">Tombol simulasi hanya ada di mode demo.</p>
    </Panel>
  );
}
