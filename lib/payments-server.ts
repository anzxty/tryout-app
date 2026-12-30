import { after } from "next/server";
import { getTransactionStatus, isPayPageUrl, toOrderStatus, type OrderStatus, type TransactionStatus } from "@/lib/midtrans";
import { sendReceipt } from "@/lib/receipt-email";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Settles an order from Midtrans' own record of it (never from what a browser or a notification
 * body claims). Safe to call repeatedly: fulfil_order only grants once. Returns the order status.
 */
export async function settleFromMidtrans(orderId: string): Promise<OrderStatus | null> {
  return settle(orderId, await getTransactionStatus(orderId));
}

export async function settle(orderId: string, tx: TransactionStatus | null): Promise<OrderStatus | null> {
  if (!tx) return null;
  let status = toOrderStatus(tx.transaction_status, tx.fraud_status);
  let providerStatus = tx.transaction_status ?? null;
  if (status === "pending") return "pending";
  const db = createAdminClient();
  // Read first: only the change from unpaid to paid sends the receipt, not every later confirmation.
  const { data: before, error: readError } = await db.from("orders").select("status, qr_url").eq("id", orderId).maybeSingle();
  if (readError && status !== "paid") throw readError;
  if (status === "failed") {
    // On Midtrans' page the buyer can try another method after a refusal, so the order must stay open.
    if (isPayPageUrl(before?.qr_url)) return "pending";
    // A QRIS code is only cancelled to make room for another payment (lib/open-payment.ts): closed, not refused.
    if (tx.transaction_status === "cancel") [status, providerStatus] = ["expired", "closed"];
  }
  const { data, error } = await db.rpc("fulfil_order", {
    p_order: orderId,
    p_ref: tx.transaction_id ?? null,
    p_status: status,
    p_provider_status: providerStatus,
    // The database refuses to unlock when this is less than the order's price (0 when missing).
    p_amount: Number(tx.gross_amount) || 0,
  });
  if (error) throw error;
  if (status === "paid" && data !== "paid") {
    console.error("Midtrans payment does not cover the order", { order_id: orderId, gross_amount: tx.gross_amount });
  }
  // After the answer went out, so the buyer never waits for the email.
  if (data === "paid" && before && before.status !== "paid") after(() => sendReceipt(orderId));
  return data as OrderStatus;
}

/**
 * Settles a recent unpaid order whose notification never arrived. An order whose payment page closed
 * without the buyer choosing a method can never be paid: it is marked expired so it is not asked again.
 */
export async function recoverOrder(order: { id: string; expires_at: string | null }): Promise<OrderStatus | null> {
  const tx = await getTransactionStatus(order.id);
  if (tx) return settle(order.id, tx);
  if (order.expires_at && new Date(order.expires_at).getTime() < Date.now() - 10 * 60_000) {
    const { error } = await createAdminClient().rpc("fulfil_order", { p_order: order.id, p_ref: null, p_status: "expired", p_provider_status: "expire" });
    if (error) throw error;
    return "expired";
  }
  return null;
}

/** False when a browser says the request comes from another website. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
