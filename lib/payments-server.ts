import { PAYMENT_METHOD, getTransactionStatus, toOrderStatus, type OrderStatus } from "@/lib/midtrans";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Settles an order from Midtrans' own record of it (never from what a browser or a notification
 * body claims). Safe to call repeatedly: fulfil_order only grants once. Returns the order status.
 */
export async function settleFromMidtrans(orderId: string): Promise<OrderStatus | null> {
  const tx = await getTransactionStatus(orderId);
  if (!tx) return null;
  const status = toOrderStatus(tx.transaction_status, tx.fraud_status);
  if (status === "pending") return "pending";
  // On Midtrans' page the buyer can try another method after a refusal, so the order must stay open.
  if (status === "failed" && PAYMENT_METHOD === "snap") return "pending";
  const { data, error } = await createAdminClient().rpc("fulfil_order", {
    p_order: orderId,
    p_ref: tx.transaction_id ?? null,
    p_status: status,
    p_provider_status: tx.transaction_status ?? null,
  });
  if (error) throw error;
  return data as OrderStatus;
}

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
