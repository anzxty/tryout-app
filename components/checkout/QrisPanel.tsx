"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, Copy, Download, ExternalLink, FlaskConical, Loader2, RefreshCw, ScanLine, Smartphone, Wallet } from "lucide-react";
import { formatRupiah } from "@/data/plans";
import { rememberPurchase, trackCheckout } from "@/lib/analytics";
import { formatClock } from "@/lib/format";
import type { OpenPayment, PaymentStart } from "@/app/api/payments/route";
import { Panel } from "@/components/ui/primitives";
import { Button, buttonClass } from "@/components/ui/Button";
import { refreshPlan } from "@/lib/usePlan";
import { useUser } from "@/lib/supabase/useUser";

const POLL_MS = 3000;

type Live = PaymentStart & { deadline: number };
type State = { mode: "loading" } | { mode: "live"; order: Live } | { mode: "error"; message: string; open?: OpenPayment };

const openHref = (o: OpenPayment) => (o.item === "plan" ? `/checkout/${o.plan}` : "/checkout/soal-tambahan");
const clock = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

/**
 * QRIS payment through Midtrans, waiting until the server confirms it. On a phone, which can't scan its own
 * screen, the buyer saves the code and picks it from the gallery in the payment app.
 * The browser never marks an order paid.
 */
export function QrisPanel({
  total,
  item,
  plan,
  successHref,
}: {
  total: number;
  item: "plan" | "tryout_tambahan";
  plan?: "persiapan" | "lengkap";
  successHref: (orderId: string) => string;
}) {
  const router = useRouter();
  const { user } = useUser();
  const userId = user?.id;
  const [state, setState] = useState<State>({ mode: "loading" });
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const done = useRef(false);

  const start = useCallback(async () => {
    setState({ mode: "loading" });
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item, plan }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        const p = body as PaymentStart;
        setState({ mode: "live", order: { ...p, deadline: new Date(p.expiresAt).getTime() } });
        trackCheckout({ orderId: p.orderId, item, plan, amount: p.amount });
      } else if (res.status === 503) {
        setState({ mode: "error", message: "Pembayaran belum tersedia. Silakan coba lagi nanti." });
      } else {
        setState({ mode: "error", message: body.error ?? "Kode pembayaran gagal dibuat. Coba lagi.", open: body.open });
      }
    } catch {
      setState({ mode: "error", message: "Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi." });
    }
    setNow(Date.now());
  }, [item, plan]);

  useEffect(() => {
    void start();
  }, [start]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const liveId = state.mode === "live" ? state.order.orderId : null;

  /** Asks the server (which asks Midtrans) whether the order is paid. */
  const check = useCallback(async () => {
    if (!liveId || done.current) return;
    try {
      const res = await fetch(`/api/payments/${liveId}`, { cache: "no-store" });
      if (!res.ok) return;
      const { status, closed, amount } = (await res.json()) as { status: string; closed: boolean; amount: number };
      if (status === "paid" && !done.current) {
        done.current = true;
        rememberPurchase({ orderId: liveId, item, plan, amount });
        // The plan the header and success page show was read before paying: read it again first.
        if (userId) await refreshPlan(userId).catch(() => undefined);
        router.push(successHref(liveId));
      } else if (closed) {
        // Only if it is still on screen.
        setState((s) =>
          s.mode === "live" && s.order.orderId === liveId
            ? { mode: "error", message: "Pembayaran ini sudah ditutup karena pembayaran baru dibuka di tab atau perangkat lain." }
            : s,
        );
      } else if (status === "failed") {
        setState({ mode: "error", message: "Pembayaran ditolak. Silakan buat kode baru dan coba lagi." });
      }
    } catch {
      // Offline for a moment: the next poll tries again.
    }
  }, [liveId, item, plan, router, successHref, userId]);

  useEffect(() => {
    if (!liveId) return;
    const t = setInterval(check, POLL_MS);
    const onFocus = () => void check();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [liveId, check]);

  if (state.mode === "loading") {
    return (
      <Panel className="flex min-h-96 flex-col items-center justify-center gap-3 p-8 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" /> Membuat kode pembayaran…
      </Panel>
    );
  }

  if (state.mode === "error") {
    return (
      <Panel className="flex min-h-96 flex-col items-center justify-center gap-4 p-8 text-center">
        <p role="alert" className="max-w-sm text-sm text-red-600">
          {state.message}
          {state.open?.expiresAt && ` (sampai pukul ${clock(state.open.expiresAt)})`}
        </p>
        <div className="flex gap-3">
          <Link href="/dashboard" className={buttonClass("outline", "sm")}>Kembali</Link>
          {state.open && (
            <Link href={openHref(state.open)} className={buttonClass("green", "sm")}>Lanjutkan pembayaran</Link>
          )}
          <Button variant="dark" size="sm" onClick={() => void start()}>
            <RefreshCw className="h-3.5 w-3.5" /> Coba lagi
          </Button>
        </div>
      </Panel>
    );
  }

  const live = state.order;
  const remaining = Math.max(0, Math.round((live.deadline - now) / 1000));
  const expired = remaining === 0;
  const { qrUrl } = live;
  // phone: what to do when this page is open on the phone that pays.
  const steps = [
    { icon: Smartphone, text: "Buka aplikasi bank atau e-wallet", phone: "Unduh kode QR, atau ambil screenshot" },
    { icon: ScanLine, text: "Pindai kode QRIS", phone: "Buka QRIS di aplikasi bank atau e-wallet, lalu pilih gambar dari galeri" },
    { icon: Wallet, text: "Cek nominal lalu bayar", phone: "Cek nominal, bayar, lalu kembali ke halaman ini" },
  ];

  async function copyQrUrl() {
    await navigator.clipboard.writeText(qrUrl).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Panel className="p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xl font-semibold">Bayar dengan QRIS</div>
          <div className="mt-0.5 truncate text-xs text-muted">No. pesanan {live.orderId.slice(0, 8).toUpperCase()}</div>
        </div>
        <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${expired ? "bg-red-100 text-red-700" : "bg-ink text-white"}`}>
          <Clock className="h-3.5 w-3.5" /> {expired ? "Kedaluwarsa" : formatClock(remaining)}
        </span>
      </div>

      <div className="mx-auto mt-6 max-w-xs rounded-3xl bg-white p-5 shadow-soft">
        <div className="text-[11px] font-semibold text-muted">TryoutApp</div>
        <div className="relative mt-3">
          <img src={qrUrl} alt="Kode QRIS pembayaran" className={`aspect-square w-full ${expired ? "opacity-20" : ""}`} />
          {expired && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Button variant="dark" size="sm" onClick={() => void start()}>
                <RefreshCw className="h-3.5 w-3.5" /> Buat kode baru
              </Button>
            </div>
          )}
        </div>
        <div className="mt-4 text-center">
          <div className="text-[11px] text-muted">Total pembayaran</div>
          <div className="font-display text-2xl font-semibold">{formatRupiah(live.amount ?? total)}</div>
          <div className="mt-2 text-[11px] text-muted">Bisa dibayar dari aplikasi bank atau e-wallet apa pun yang mendukung QRIS.</div>
        </div>
      </div>
      {!expired && (
        <div className="mt-4 flex justify-center">
          <a href={`/api/payments/${live.orderId}/qr`} download className={buttonClass("green", "lg", "w-full sm:hidden")}>
            <Download className="h-4 w-4" /> Unduh kode QR
          </a>
          <a href={`/api/payments/${live.orderId}/qr`} download className={buttonClass("outline", "sm", "hidden sm:inline-flex")}>
            <Download className="h-3.5 w-3.5" /> Unduh kode QR
          </a>
        </div>
      )}

      {live.sandbox && (
        <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-xs text-amber-900">
          <div className="flex items-center gap-1.5 font-semibold">
            <FlaskConical className="h-3.5 w-3.5" /> Mode uji (sandbox Midtrans)
          </div>
          <p className="mt-1">Jangan bayar dengan uang sungguhan. Salin URL QR, lalu bayar di simulator QRIS Midtrans.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void copyQrUrl()}>
              <Copy className="h-3.5 w-3.5" /> {copied ? "Tersalin" : "Salin URL QR"}
            </Button>
            {live.simulatorUrl && (
              <a href={live.simulatorUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "sm")}>
                <ExternalLink className="h-3.5 w-3.5" /> Buka simulator QRIS
              </a>
            )}
          </div>
        </div>
      )}

      <ol className="mt-7 grid gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.text} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-xs sm:flex-col sm:items-start">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <s.icon className="h-4 w-4" />
            </span>
            <span>
              <span className="font-semibold">{i + 1}.</span> <span className="sm:hidden">{s.phone}</span>
              <span className="hidden sm:inline">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      {/* Batalkan left, main action right; on mobile the action stacks on top. */}
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
        <Link href="/dashboard" className={buttonClass("outline", "lg")}>
          Batalkan
        </Link>
        {/* Not a button to press: the page checks by itself every few seconds. */}
        <Button variant="waiting" size="lg" className="sm:flex-1" disabled>
          <Loader2 className="h-4 w-4 animate-spin" /> Menunggu pembayaran…
        </Button>
      </div>
      <p className="mt-3 text-center text-[11px] text-muted">Halaman ini otomatis lanjut setelah pembayaran diterima.</p>
    </Panel>
  );
}
