"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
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
 * Payment through Midtrans, waiting until the server confirms it. Default: Midtrans' payment page, opened on
 * the phone by scanning our QR with its camera (or with a button when already on a phone). With
 * MIDTRANS_PAYMENT_METHOD gopay or qris: Midtrans' own payment QR.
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
  const [changing, setChanging] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);
  const done = useRef(false);

  /** change: cancel the running payment for a new one (another method). Refused → the running one stays on screen. */
  const start = useCallback(async (change = false) => {
    setChangeError(null);
    if (change) setChanging(true);
    else setState({ mode: "loading" });
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item, plan, change }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        const p = body as PaymentStart;
        setState({ mode: "live", order: { ...p, deadline: new Date(p.expiresAt).getTime() } });
        trackCheckout({ orderId: p.orderId, item, plan, amount: p.amount });
      } else if (change) {
        setChangeError(res.status === 409 ? "Pembayaran ini tidak bisa dibatalkan sekarang. Selesaikan dulu, atau tunggu sampai waktunya habis." : body.error ?? "Metode gagal diganti. Coba lagi.");
      } else if (res.status === 503) {
        setState({ mode: "error", message: "Pembayaran belum tersedia. Silakan coba lagi nanti." });
      } else {
        setState({ mode: "error", message: body.error ?? "Kode pembayaran gagal dibuat. Coba lagi.", open: body.open });
      }
    } catch {
      const message = "Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.";
      if (change) setChangeError(message);
      else setState({ mode: "error", message });
    }
    setChanging(false);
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
      const { status, started, closed, amount } = (await res.json()) as { status: string; started: boolean; closed: boolean; amount: number };
      if (status === "paid" && !done.current) {
        done.current = true;
        rememberPurchase({ orderId: liveId, item, plan, amount });
        // The plan the header and success page show was read before paying: read it again first.
        if (userId) await refreshPlan(userId).catch(() => undefined);
        router.push(successHref(liveId));
      } else if (closed) {
        // Only if it is still on screen: "change" replaces it with the new one.
        setState((s) =>
          s.mode === "live" && s.order.orderId === liveId
            ? { mode: "error", message: "Pembayaran ini sudah ditutup karena pembayaran baru dibuka di tab atau perangkat lain." }
            : s,
        );
      } else if (started) {
        setState((s) => (s.mode === "live" && s.order.orderId === liveId && !s.order.started ? { mode: "live", order: { ...s.order, started } } : s));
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
  const gopay = live.method === "gopay";
  const { payUrl, qrUrl } = live;
  const steps = payUrl
    ? [
        { icon: ScanLine, text: "Pindai kode dengan kamera HP, atau tekan Lanjut ke pembayaran" },
        { icon: Wallet, text: "Pilih GoPay atau transfer bank" },
        { icon: Smartphone, text: "Cek nominal lalu bayar" },
      ]
    : gopay
    ? [
        { icon: Smartphone, text: "Buka aplikasi GoPay atau Gojek" },
        { icon: ScanLine, text: "Pindai kode QR, atau tekan Buka GoPay di HP" },
        { icon: Wallet, text: "Cek nominal lalu bayar" },
      ]
    : [
        { icon: Smartphone, text: "Buka aplikasi bank atau e-wallet" },
        { icon: ScanLine, text: "Pindai kode QRIS" },
        { icon: Wallet, text: "Cek nominal lalu bayar" },
      ];

  /** Midtrans' QR image is downloaded as is; if the browser blocks that, it opens in a new tab. */
  async function downloadQr() {
    if (!qrUrl) return;
    try {
      const blob = await (await fetch(qrUrl)).blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `tryoutapp-${live.method}-${live.orderId.slice(0, 8)}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      window.open(qrUrl, "_blank", "noopener");
    }
  }

  async function copyQrUrl() {
    await navigator.clipboard.writeText(qrUrl ?? "").catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Panel className="p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xl font-semibold">{payUrl ? "Bayar lewat GoPay" : `Bayar dengan ${gopay ? "GoPay" : "QRIS"}`}</div>
          <div className="mt-0.5 truncate text-xs text-muted">No. pesanan {live.orderId.slice(0, 8).toUpperCase()}</div>
        </div>
        <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${expired ? "bg-red-100 text-red-700" : "bg-ink text-white"}`}>
          <Clock className="h-3.5 w-3.5" /> {expired ? "Kedaluwarsa" : formatClock(remaining)}
        </span>
      </div>

      {payUrl && !expired && (
        <a href={payUrl} className={`${buttonClass("green", "lg")} mt-6 w-full sm:hidden`}>
          <Wallet className="h-4 w-4" /> Lanjut ke pembayaran
        </a>
      )}

      {gopay && live.deeplinkUrl && !expired && (
        // A phone can't scan its own screen: open the GoPay app with this order instead.
        <a href={live.deeplinkUrl} className={`${buttonClass("green", "lg")} mt-6 w-full sm:hidden`}>
          <Wallet className="h-4 w-4" /> Buka aplikasi GoPay
        </a>
      )}

      <div className="mx-auto mt-6 max-w-xs rounded-3xl bg-white p-5 shadow-soft">
        <div className="text-[11px] font-semibold text-muted">TryoutApp</div>
        <div className={`relative mt-3 ${payUrl && !expired ? "hidden sm:block" : ""}`}>
          {payUrl ? (
            <QRCodeSVG value={payUrl} title="Kode QR halaman pembayaran" marginSize={2} className={`h-auto w-full ${expired ? "opacity-20" : ""}`} />
          ) : (
            <img src={qrUrl ?? undefined} alt={gopay ? "Kode QR pembayaran GoPay" : "Kode QRIS pembayaran"} className={`aspect-square w-full ${expired ? "opacity-20" : ""}`} />
          )}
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
          {payUrl && <div className="mt-2 hidden text-[11px] text-muted sm:block">Pindai dengan kamera HP, bukan dengan pemindai di aplikasi GoPay.</div>}
          {gopay && <div className="mt-2 text-[11px] text-muted">Hanya bisa dibayar dengan aplikasi GoPay atau Gojek.</div>}
        </div>
      </div>
      {qrUrl && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" size="sm" onClick={() => void downloadQr()} disabled={expired}>
            <Download className="h-3.5 w-3.5" /> Unduh kode QR
          </Button>
        </div>
      )}

      {payUrl && live.started && !expired && (
        <div className="mt-5 flex flex-col items-center gap-2 text-center text-xs text-muted">
          <p>Metode pembayaran sudah dipilih. Lanjutkan di HP, atau ganti metode. Pembayaran lama akan dibatalkan, jadi jangan ganti kalau kamu sudah membayar.</p>
          <Button variant="outline" size="sm" onClick={() => void start(true)} disabled={changing}>
            <RefreshCw className={`h-3.5 w-3.5 ${changing ? "animate-spin" : ""}`} /> Ganti metode pembayaran
          </Button>
          {changeError && <p role="alert" className="text-red-600">{changeError}</p>}
        </div>
      )}

      {live.sandbox && (
        <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-xs text-amber-900">
          <div className="flex items-center gap-1.5 font-semibold">
            <FlaskConical className="h-3.5 w-3.5" /> Mode uji (sandbox Midtrans)
          </div>
          <p className="mt-1">Jangan bayar dengan uang sungguhan.{qrUrl ? " Salin URL QR, lalu bayar di simulator QRIS Midtrans." : " Selesaikan di simulator Midtrans."}</p>
          <div className={qrUrl ? "mt-3 flex flex-wrap gap-2" : "hidden"}>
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
            <span><span className="font-semibold">{i + 1}.</span> {s.text}</span>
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
