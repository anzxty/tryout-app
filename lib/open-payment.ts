import { getPlan } from "@/data/plans";
import { EXTRA_TRYOUT_PRICE } from "@/data/catalog";
import { isPlanId } from "@/lib/plan";
import { cancelPayPage, cancelTransaction, getTransactionStatus, isPayPageUrl, toOrderStatus } from "@/lib/midtrans";
import { settle } from "@/lib/payments-server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * One open payment per buyer. Midtrans knows nothing about "the same buyer", so before a new payment is
 * handed out every older one is closed at Midtrans itself. One that cannot be closed (the buyer already
 * started paying and Midtrans refuses to cancel) stays the only one: no new payment is made next to it.
 */

export type Item = "plan" | "tryout_tambahan";

export interface OpenOrder {
  id: string;
  item: Item;
  plan: "persiapan" | "lengkap" | null;
  amount: number;
  qr_url: string | null;
  expires_at: string | null;
}

/** No payment lives longer than an hour; a day leaves room for a late answer from Midtrans. */
const LOOKBACK_MS = 24 * 3_600_000;
/** A page with less time left than this is replaced instead of shown again. */
const MIN_LEFT_MS = 10 * 60_000;

/** Orders whose payment page or QR was handed out and that are neither paid nor known to be closed. */
export async function openOrders(userId: string, exceptId?: string): Promise<OpenOrder[]> {
  let q = createAdminClient()
    .from("orders")
    .select("id, item, plan, amount, qr_url, expires_at")
    .eq("user_id", userId)
    .eq("provider", "midtrans")
    .neq("status", "paid")
    .eq("provider_status", "pending")
    .gt("created_at", new Date(Date.now() - LOOKBACK_MS).toISOString())
    .order("created_at", { ascending: false });
  if (exceptId) q = q.neq("id", exceptId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as OpenOrder[];
}

type Phase = "untouched" | "started" | "paid" | "over";

/** Where the order stands at Midtrans; settles it when it turns out paid. */
async function phase(id: string): Promise<Phase> {
  const tx = await getTransactionStatus(id);
  if (!tx) return "untouched";
  const status = toOrderStatus(tx.transaction_status, tx.fraud_status);
  if (status === "paid") {
    await settle(id, tx);
    return "paid";
  }
  return status === "pending" ? "started" : "over";
}

/** Makes sure an order can no longer be paid. "open": Midtrans would not close it. */
export async function closeOrder(o: OpenOrder): Promise<"closed" | "paid" | "open"> {
  let p = await phase(o.id);
  if (p === "started" && !(await cancelTransaction(o.id))) {
    // Refused: paid this very moment, or not cancellable.
    p = await phase(o.id);
    if (p === "started") return "open";
  }
  if (p === "paid") return "paid";
  if (isPayPageUrl(o.qr_url)) {
    if (!(await cancelPayPage(o.qr_url))) return "open";
    // A method picked just before the page closed is still payable.
    p = await phase(o.id);
    if (p === "paid") return "paid";
    if (p === "started") return "open";
  }
  const { error } = await createAdminClient().rpc("fulfil_order", { p_order: o.id, p_ref: null, p_status: "expired", p_provider_status: "closed" });
  if (error) throw error;
  return "closed";
}

/** Closes all given orders and returns the ones that stay payable. */
export async function closeAll(orders: OpenOrder[]): Promise<OpenOrder[]> {
  const results = await Promise.all(orders.map(closeOrder));
  return orders.filter((_, i) => results[i] === "open");
}

/** What the purchase costs this buyer now. The database sets the real price; this only recognises an outdated order. */
async function currentPrice(userId: string, item: Item, plan: string | null): Promise<number> {
  if (item === "tryout_tambahan") return EXTRA_TRYOUT_PRICE;
  const { data, error } = await createAdminClient().from("user_plans").select("plan").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  const price = (id: unknown) => (isPlanId(id) ? getPlan(id).price : 0);
  return price(plan) - price(data?.plan);
}

export type Resolution =
  /** Show this payment again. started: the buyer already picked a method on it. */
  | { kind: "show"; order: OpenOrder; started: boolean }
  /** Another payment is still running and cannot be closed. */
  | { kind: "blocked"; order: OpenOrder }
  | { kind: "none" };

/** Before starting a payment: reuse the open one for the same purchase, close everything else. */
export async function resolveOpenPayment(userId: string, item: Item, plan: string | null, change: boolean): Promise<Resolution> {
  const orders = await openOrders(userId);
  if (!orders.length) return { kind: "none" };
  const price = await currentPrice(userId, item, plan);
  let keep: { order: OpenOrder; started: boolean } | null = null;
  const others: OpenOrder[] = [];
  for (const o of orders) {
    const same = o.item === item && o.plan === plan && o.amount === price;
    if (keep || !same) {
      others.push(o);
      continue;
    }
    const p = await phase(o.id);
    // Paid while nobody was looking: the page shows it and moves on to the success page.
    if (p === "paid") return { kind: "show", order: o, started: true };
    const left = o.expires_at ? new Date(o.expires_at).getTime() - Date.now() : 0;
    if (!change && ((p === "started" && left > 0) || (p === "untouched" && left > MIN_LEFT_MS))) keep = { order: o, started: p === "started" };
    else others.push(o);
  }
  const stuck = await closeAll(others);
  if (keep) return { kind: "show", ...keep };
  return stuck.length ? { kind: "blocked", order: stuck[0] } : { kind: "none" };
}
