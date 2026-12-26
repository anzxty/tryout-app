"use client";

import Link from "next/link";
import { useEffect } from "react";
import { MonitorSmartphone } from "lucide-react";
import { rememberPurchase } from "@/lib/analytics";
import { Panel } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/Button";

const POLL_MS = 3000;

/**
 * After Midtrans' page. The address says nothing trustworthy about the payment, so this never claims it
 * succeeded: signed in as the buyer, the server's answer leads to the success page; otherwise (a phone
 * that scanned the QR) it points back to the computer, which moves on by itself.
 */
export function PaymentReturn({ orderId }: { orderId: string | null }) {

  useEffect(() => {
    if (!orderId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const check = async () => {
      try {
        const res = await fetch(`/api/payments/${encodeURIComponent(orderId)}`, { cache: "no-store" });
        if (res.status === 401 || res.status === 404) return; // Not the buyer's signed-in device.
        if (res.ok) {
          const { status, item, plan, amount } = (await res.json()) as { status: string; item: string; plan: string | null; amount: number };
          if (!active) return;
          if (status === "paid") {
            rememberPurchase({ orderId, item, plan, amount });
            // Full load: the plan shown in the header must be read again.
            window.location.replace(`/checkout/sukses?order=${orderId}${item === "tryout_tambahan" ? "&item=soal-tambahan" : ""}`);
            return;
          }
        }
      } catch {
        // Offline for a moment: tries again.
      }
      if (active) timer = setTimeout(check, POLL_MS);
    };
    void check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [orderId]);

  return (
    <main className="container flex min-h-screen items-center justify-center py-10">
      <Panel className="max-w-md p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700">
          <MonitorSmartphone className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-2xl font-medium">Kembali ke halaman TryoutApp kamu</h1>
        <p className="mt-3 text-sm text-muted">
          Kalau sudah membayar, halaman pembayaran di komputer kamu lanjut sendiri begitu pembayaran diterima. Kalau belum, pindai kodenya lagi.
        </p>
        <p className="mt-3 text-sm text-muted">Memakai HP ini saja? Masuk ke akun kamu untuk melihat aksesnya.</p>
        <Link href="/dashboard" className={buttonClass("green", "lg", "mt-7")}>Buka dashboard</Link>
      </Panel>
    </main>
  );
}
