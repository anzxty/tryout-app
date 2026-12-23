import { NextResponse, type NextRequest } from "next/server";
import { getPlan } from "@/data/plans";
import { MIDTRANS_IS_PRODUCTION, MidtransError, PAYMENT_METHOD, QRIS_SIMULATOR_URL, cancelPayPage, cancelTransaction, createCharge, createPayPage, isMidtransConfigured, isPayPageUrl, midtransSetup, type PaymentMethod } from "@/lib/midtrans";
import { closeAll, openOrders, resolveOpenPayment, type Item, type OpenOrder } from "@/lib/open-payment";
import { isSameOrigin } from "@/lib/payments-server";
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
  /** The buyer already picked a method on Midtrans' page; changing it means cancelling this payment. */
  started: boolean;
  sandbox: boolean;
  simulatorUrl: string | null;
}

/** Sent with a 409 when another payment has to be finished first. */
export interface OpenPayment {
  item: Item;
  plan: "persiapan" | "lengkap" | null;
  expiresAt: string | null;
}

interface Order {
  id: string;
  amount: number;
  plan: "persiapan" | "lengkap" | null;
  /** The order was already open, from an earlier visit or another tab. */
  reused?: boolean;
  pay_url?: string | null;
  expires_at?: string | null;
}

/** Another tab is creating this order's payment page: Midtrans refuses two requests for one order at once. */
async function waitForPage(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 400));
    const { data } = await supabase.from("orders").select("status, pay_url:qr_url, expires_at").eq("id", id).maybeSingle();
    if (!data || data.pay_url || data.status !== "pending") return { pay_url: data?.pay_url ?? null, expires_at: data?.expires_at ?? null };
  }
  return { pay_url: null, expires_at: null };
}

/** The checkout page's view of an order whose page or QR is at `url`. */
const paymentStart = (o: { id: string; amount: number }, url: string, expiresAt: string, started = false, deeplinkUrl: string | null = null): PaymentStart => ({
  orderId: o.id,
  amount: o.amount,
  method: isPayPageUrl(url) ? "snap" : PAYMENT_METHOD,
  payUrl: isPayPageUrl(url) ? url : null,
  qrUrl: isPayPageUrl(url) ? null : url,
  deeplinkUrl,
  expiresAt,
  started,
  sandbox: !MIDTRANS_IS_PRODUCTION,
  simulatorUrl: MIDTRANS_IS_PRODUCTION ? null : QRIS_SIMULATOR_URL,
});

/** Another payment of this buyer is still running: the page links to it instead of opening a second one. */
const blockedBy = (o: OpenOrder) =>
  NextResponse.json(
    {
      error: "Kamu masih punya pembayaran yang sedang berjalan. Selesaikan dulu, atau tunggu sampai waktunya habis.",
      open: { item: o.item, plan: o.plan, expiresAt: o.expires_at } satisfies OpenPayment,
    },
    { status: 409 },
  );

const failed = () => NextResponse.json({ error: "Kode pembayaran gagal dibuat. Coba lagi sebentar lagi." }, { status: 502 });

/** Starts a payment: a pending order (price set by the database) and a Midtrans payment page or QR charge. */
export async function POST(request: NextRequest) {
  if (!isMidtransConfigured() || !isAdminClientConfigured()) {
    return NextResponse.json({ error: "Pembayaran belum dikonfigurasi" }, { status: 503 });
  }

  if (!isSameOrigin(request)) return NextResponse.json({ error: "Permintaan ditolak" }, { status: 403 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk dulu" }, { status: 401 });

  const { error: ended } = await supabase.rpc("require_active_session");
  if (ended) {
    if (!ended.message.includes("session_ended")) return failed();
    return NextResponse.json({ error: "Akun ini masuk di perangkat lain. Silakan masuk lagi." }, { status: 401 });
  }

  const body = ((await request.json().catch(() => null)) ?? {}) as { item?: unknown; plan?: unknown; change?: unknown };
  const item = body.item === "tryout_tambahan" ? "tryout_tambahan" : "plan";
  const plan = item === "plan" && (body.plan === "persiapan" || body.plan === "lengkap") ? body.plan : null;
  if (item === "plan" && !plan) return NextResponse.json({ error: "Pesanan tidak valid" }, { status: 409 });

  // Only one payment may be open: show the running one again, or close it before making a new one.
  try {
    const open = await resolveOpenPayment(user.id, item, plan, body.change === true);
    if (open.kind === "blocked") return blockedBy(open.order);
    if (open.kind === "show") return NextResponse.json(paymentStart(open.order, open.order.qr_url ?? "", open.order.expires_at ?? "", open.started));
  } catch (e) {
    console.error("Open payment check failed", e instanceof MidtransError ? e.message : e, midtransSetup());
    return failed();
  }

  // Another tab may be making the same order right now: wait for its page instead of making a second one.
  const createOrder = (reuse: boolean) => supabase.rpc("create_order", { p_item: item, p_plan: plan, p_reuse: reuse });
  let { data: order, error } = await createOrder(true);
  if (order?.reused) {
    if (!order.pay_url) order = { ...order, ...(await waitForPage(supabase, order.id)) };
    if (order.pay_url && order.expires_at) return NextResponse.json(paymentStart(order as Order, order.pay_url, order.expires_at));
    ({ data: order, error } = await createOrder(false));
  }
  if (error || !order) {
    if (error?.message.includes("too_many_orders")) {
      return NextResponse.json({ error: "Terlalu banyak percobaan pembayaran. Coba lagi dalam satu jam." }, { status: 429 });
    }
    return NextResponse.json({ error: error?.message.includes("sudah aktif") ? error.message : "Pesanan tidak valid" }, { status: 409 });
  }
  const o = order as Order;
  const admin = createAdminClient();
  const fail = (providerStatus: string) => admin.rpc("fulfil_order", { p_order: o.id, p_ref: null, p_status: "failed", p_provider_status: providerStatus });
  try {
    // A tab that was faster: its payment got handed out after the check above. create_order runs one at a time
    // per buyer and turned that order "expired", so from here on no other tab can hand one out unnoticed.
    const [stuck] = await closeAll(await openOrders(user.id, o.id));
    if (stuck) {
      await fail("not_opened");
      return blockedBy(stuck);
    }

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
    const url = charge.payUrl ?? charge.qrUrl;

    // attach_charge skips an order that a newer one replaced meanwhile: then this page must not be used.
    const { data: saved, error: savedError } = await admin.from("orders").select("qr_url").eq("id", o.id).single();
    if (savedError || saved.qr_url !== url) {
      if (charge.payUrl) await cancelPayPage(charge.payUrl);
      else await cancelTransaction(o.id);
      if (savedError) throw savedError;
      return NextResponse.json({ error: "Pembayaran lain baru saja dibuka di tab atau perangkat lain." }, { status: 409 });
    }
    return NextResponse.json(paymentStart(o, url, charge.expiresAt, false, charge.deeplinkUrl));
  } catch (e) {
    await fail("charge_error");
    console.error("Midtrans charge failed", e instanceof MidtransError ? e.message : e, midtransSetup());
    return failed();
  }
}
