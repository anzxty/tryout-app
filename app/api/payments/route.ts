import { NextResponse, type NextRequest } from "next/server";
import { getPlan } from "@/data/plans";
import { MIDTRANS_IS_PRODUCTION, MidtransError, PAYMENT_METHOD, QRIS_SIMULATOR_URL, createCharge, createPayPage, isMidtransConfigured, midtransSetup, type PaymentMethod } from "@/lib/midtrans";
import { createAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** What the checkout page gets back: Midtrans' payment page (snap) or the QR image (gopay, qris). */
export interface PaymentStart {
  orderId: string;
  amount: number;
  method: PaymentMethod;
  payUrl: string | null;
  qrUrl: string | null;
  /** GoPay only: opens the GoPay app on a phone. */
  deeplinkUrl: string | null;
  expiresAt: string;
  sandbox: boolean;
  simulatorUrl: string | null;
}

/** Starts a payment: a pending order (price set by the database) and a Midtrans payment page or QR charge. */
export async function POST(request: NextRequest) {
  if (!isMidtransConfigured() || !isAdminClientConfigured()) {
    return NextResponse.json({ error: "Pembayaran belum dikonfigurasi" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk dulu" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { item?: string; plan?: string };
  const item = body.item === "tryout_tambahan" ? "tryout_tambahan" : "plan";
  const { data: order, error } = await supabase.rpc("create_order", { p_item: item, p_plan: item === "plan" ? body.plan ?? null : null });
  if (error || !order) {
    return NextResponse.json({ error: error?.message.includes("sudah aktif") ? error.message : "Pesanan tidak valid" }, { status: 409 });
  }
  const o = order as { id: string; amount: number; plan: "persiapan" | "lengkap" | null };

  const admin = createAdminClient();
  try {
    const input = {
      orderId: o.id,
      amount: o.amount,
      itemId: item === "plan" ? `paket-${o.plan}` : "tryout-tambahan",
      itemName: item === "plan" ? `TryoutApp ${getPlan(o.plan!).name}` : "TryoutApp Soal tambahan",
      email: user.email,
      name: (user.user_metadata?.full_name as string | undefined) ?? null,
    };
    const charge =
      PAYMENT_METHOD === "snap"
        ? { ...(await createPayPage(input, new URL("/pembayaran/selesai", request.headers.get("origin") ?? request.nextUrl.origin).toString())), transactionId: null, qrUrl: null, deeplinkUrl: null }
        : { ...(await createCharge(input, PAYMENT_METHOD)), payUrl: null };
    const { error: attachError } = await admin.rpc("attach_charge", {
      p_order: o.id,
      p_ref: charge.transactionId,
      p_qr_url: charge.payUrl ?? charge.qrUrl,
      p_expires: charge.expiresAt,
    });
    if (attachError) throw attachError;

    const result: PaymentStart = {
      orderId: o.id,
      amount: o.amount,
      method: PAYMENT_METHOD,
      payUrl: charge.payUrl,
      qrUrl: charge.qrUrl,
      deeplinkUrl: charge.deeplinkUrl,
      expiresAt: charge.expiresAt,
      sandbox: !MIDTRANS_IS_PRODUCTION,
      simulatorUrl: MIDTRANS_IS_PRODUCTION ? null : QRIS_SIMULATOR_URL,
    };
    return NextResponse.json(result);
  } catch (e) {
    await admin.rpc("fulfil_order", { p_order: o.id, p_ref: null, p_status: "failed", p_provider_status: "charge_error" });
    console.error("Midtrans charge failed", e instanceof MidtransError ? e.message : e, midtransSetup());
    return NextResponse.json({ error: "Kode pembayaran gagal dibuat. Coba lagi sebentar lagi." }, { status: 502 });
  }
}
