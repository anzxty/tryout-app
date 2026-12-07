"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, Copy, Download, ExternalLink, FlaskConical, Loader2, RefreshCw, ScanLine, Smartphone, Wallet } from "lucide-react";
import { formatRupiah } from "@/data/plans";
import { formatClock } from "@/lib/format";
import type { PaymentStart } from "@/app/api/payments/route";
import { Panel } from "@/components/ui/primitives";
import { Button, buttonClass } from "@/components/ui/Button";
import { refreshPlan } from "@/lib/usePlan";
import { useUser } from "@/lib/supabase/useUser";
import { DemoQr } from "./DemoQr";

const DEMO_MINUTES = 15;
const POLL_MS = 3000;

type Live = PaymentStart & { deadline: number };
type Demo = { orderId: string; deadline: number };
type State =
  | { mode: "loading" }
  | { mode: "live"; order: Live }
  | { mode: "demo"; order: Demo }
  | { mode: "error"; message: string };

/**
 * QRIS payment. With Midtrans configured it shows Midtrans' real QR and waits until the server
 * confirms the payment with Midtrans; the browser never marks an order paid. Without Midtrans
 * (local development) it falls back to the demo QR and its "simulate" button.
 */
export function QrisPanel({
  total,
  item,
  plan,
  onDemoPay,
  successHref,
  onModeChange,
}: {
  total: number;
  item: "plan" | "tryout_tambahan";
  plan?: "persiapan" | "lengkap";
  /** Demo mode only: grants the purchase without paying. */
  onDemoPay: () => Promise<unknown>;
  successHref: (orderId: string) => string;
  /** Tells the page whether real payments (live) or the demo are shown. */
  onModeChange?: (mode: "live" | "demo") => void;
}) {
  const router = useRouter();
  const { user } = useUser();
  const userId = user?.id;
  const [state, setState] = useState<State>({ mode: "loading" });
  const [now, setNow] = useState(() => Date.now());
  const [paying, setPaying] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);
  const done = useRef(false);

  const start = useCallback(async () => {
    setState({ mode: "loading" });
    setNote(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item, plan }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 503 && body.demo) {
        setState({ mode: "demo", order: { orderId: `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, deadline: Date.now() + DEMO_MINUTES * 60_000 } });
      } else if (res.ok) {
        const p = body as PaymentStart;
        setState({ mode: "live", order: { ...p, deadline: new Date(p.expiresAt).getTime() } });
      } else {
        setState({ mode: "error", message: body.error ?? "Kode QRIS gagal dibuat. Coba lagi." });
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

  useEffect(() => {
    if (state.mode === "live" || state.mode === "demo") onModeChange?.(state.mode);
  }, [state.mode, onModeChange]);

  /** Asks the server (which asks Midtrans) whether the order is paid. */
  const check = useCallback(async () => {
    if (!liveId || done.current) return;
    try {
      const res = await fetch(`/api/payments/${liveId}`, { cache: "no-store" });
      if (!res.ok) return;
      const { status } = (await res.json()) as { status: string };
      if (status === "paid" && !done.current) {
        done.current = true;
        // The plan the header and success page show was read before paying: read it again first.
        if (userId) await refreshPlan(userId).catch(() => undefined);
        router.push(successHref(liveId));
      } else if (status === "failed") {
        setState({ mode: "error", message: "Pembayaran ditolak. Silakan buat kode baru dan coba lagi." });
      }
    } catch {
      // Offline for a moment: the next poll tries again.
    }
  }, [liveId, router, successHref, userId]);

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
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" /> Membuat kode QRIS…
      </Panel>
    );
  }

  if (state.mode === "error") {
    return (
      <Panel className="flex min-h-96 flex-col items-center justify-center gap-4 p-8 text-center">
        <p role="alert" className="max-w-sm text-sm text-red-600">{state.message}</p>
        <div className="flex gap-3">
          <Link href="/dashboard" className={buttonClass("outline", "sm")}>Kembali</Link>
          <Button variant="dark" size="sm" onClick={() => void start()}>
            <RefreshCw className="h-3.5 w-3.5" /> Coba lagi
          </Button>
        </div>
      </Panel>
    );
  }

  const order = state.order;
  const live = state.mode === "live" ? state.order : null;
  const remaining = Math.max(0, Math.round((order.deadline - now) / 1000));
  const expired = remaining === 0;

  /** Demo: saves the generated QR as a PNG. Live: Midtrans' QR image is downloaded as is. */
  async function downloadQr() {
    if (live) {
      try {
        const blob = await (await fetch(live.qrUrl)).blob();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `tryoutapp-qris-${live.orderId.slice(0, 8)}.png`;
        a.click();
        URL.revokeObjectURL(a.href);
      } catch {
        window.open(live.qrUrl, "_blank", "noopener");
      }
      return;
    }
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
      a.download = `tryoutapp-qris-demo-${order.orderId}.png`;
      a.click();
    };
    img.src = url;
  }

  async function simulatePaid() {
    setPaying(true);
    setNote(null);
    try {
      await Promise.all([onDemoPay(), new Promise((r) => setTimeout(r, 800))]);
      router.push(successHref(order.orderId));
    } catch {
      setPaying(false);
      setNote("Pembayaran gagal diproses. Periksa koneksi lalu coba lagi.");
    }
  }

  async function copyQrUrl() {
    if (!live) return;
    await navigator.clipboard.writeText(live.qrUrl).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Panel className="p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xl font-semibold">Bayar dengan QRIS</div>
          <div className="mt-0.5 truncate text-xs text-muted">No. pesanan {live ? live.orderId.slice(0, 8).toUpperCase() : order.orderId}</div>
        </div>
        <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${expired ? "bg-red-100 text-red-700" : "bg-ink text-white"}`}>
          <Clock className="h-3.5 w-3.5" /> {expired ? "Kedaluwarsa" : formatClock(remaining)}
        </span>
      </div>

      <div className="mx-auto mt-6 max-w-xs rounded-3xl bg-white p-5 shadow-soft">
        <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
          <span>{live ? "TryoutApp" : "TryoutApp (Demo)"}</span>
          {!live && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">CONTOH</span>}
        </div>
        <div ref={qrRef} className="relative mt-3">
          {live ? (
            <img src={live.qrUrl} alt="Kode QRIS pembayaran" className={`aspect-square w-full ${expired ? "opacity-20" : ""}`} />
          ) : (
            <DemoQr seed={order.orderId} className={`aspect-square w-full ${expired ? "opacity-20" : ""}`} />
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
          <div className="font-display text-2xl font-semibold">{formatRupiah(live?.amount ?? total)}</div>
        </div>
      </div>
      <div className="mt-4 flex justify-center">
        <Button variant="outline" size="sm" onClick={() => void downloadQr()} disabled={expired}>
          <Download className="h-3.5 w-3.5" /> Unduh kode QR
        </Button>
      </div>

      {live?.sandbox && (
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

      {/* Batalkan left, main action right; on mobile the action stacks on top. */}
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
        <Link href="/dashboard" className={buttonClass("outline", "lg")}>
          Batalkan
        </Link>
        {live ? (
          <Button variant="green" size="lg" className="sm:flex-1" onClick={() => void check()} disabled={expired}>
            <Loader2 className="h-4 w-4 animate-spin" /> Menunggu pembayaran…
          </Button>
        ) : (
          <Button variant="green" size="lg" className="sm:flex-1" onClick={simulatePaid} disabled={paying || expired}>
            {paying ? <><Loader2 className="h-4 w-4 animate-spin" /> Memproses…</> : "Simulasikan pembayaran berhasil"}
          </Button>
        )}
      </div>
      {note && <p role="alert" className="mt-3 text-center text-sm text-red-600">{note}</p>}
      <p className="mt-3 text-center text-[11px] text-muted">
        {live ? "Halaman ini otomatis lanjut setelah pembayaran diterima." : "Tombol simulasi hanya ada di mode demo."}
      </p>
    </Panel>
  );
}
