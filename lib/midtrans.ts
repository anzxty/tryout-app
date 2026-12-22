import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Midtrans Core API: GoPay (QR + app link) or QRIS. Server code only: it reads MIDTRANS_SERVER_KEY.
 * Sandbox until MIDTRANS_IS_PRODUCTION=true (then also use the production Server Key).
 */

// Trimmed: a value pasted into Vercel can carry a space or line break, which Midtrans rejects.
const SERVER_KEY = (process.env.MIDTRANS_SERVER_KEY ?? "").trim();
/**
 * Since 28 Oct 2026 Midtrans signs notifications with the account's Signature Secret Key
 * (Settings → Access Keys), not with a Server Key. For accounts set up before that, it equals
 * the old default Server Key, so the Server Key stays the fallback.
 */
const SIGNATURE_KEY = (process.env.MIDTRANS_SIGNATURE_KEY ?? "").trim() || SERVER_KEY;
export const isSignatureKeySet = () => Boolean((process.env.MIDTRANS_SIGNATURE_KEY ?? "").trim());

/** What kind of key a value looks like, never any part of it. */
export function keyKind(key: string): "missing" | "sandbox" | "production (legacy)" | "other format" {
  if (!key) return "missing";
  if (key.startsWith("SB-")) return "sandbox";
  if (key.startsWith("Mid-server-")) return "production (legacy)";
  return "other format";
}

/** For logs when Midtrans refuses a key: the mode and the kind of keys set, without revealing them. */
export function midtransSetup() {
  const raw = (name: string) => process.env[name] ?? "";
  return {
    mode: MIDTRANS_IS_PRODUCTION ? "production" : "sandbox",
    method: PAYMENT_METHOD,
    api: BASE_URL,
    serverKey: keyKind(SERVER_KEY),
    signatureKey: isSignatureKeySet() ? "set" : "not set (uses server key)",
    trimmed: ["MIDTRANS_SERVER_KEY", "MIDTRANS_SIGNATURE_KEY", "MIDTRANS_IS_PRODUCTION"].filter((n) => raw(n) !== raw(n).trim()),
  };
}
export const MIDTRANS_IS_PRODUCTION = (process.env.MIDTRANS_IS_PRODUCTION ?? "").trim().toLowerCase() === "true";
const BASE_URL = MIDTRANS_IS_PRODUCTION ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";

export type PaymentMethod = "gopay" | "qris";
/**
 * QRIS needs its own activation at Midtrans (GoPay Dynamic QRIS). Until it is active, GoPay is used:
 * the same per-order QR, but payable only in the GoPay / Gojek app. MIDTRANS_PAYMENT_METHOD=qris switches.
 */
export const PAYMENT_METHOD: PaymentMethod =
  (process.env.MIDTRANS_PAYMENT_METHOD ?? "").trim().toLowerCase() === "qris" ? "qris" : "gopay";

/** Minutes a QR code stays payable. */
export const QR_EXPIRY_MINUTES = 15;

/** Sandbox payments are made in this simulator (paste the QR image URL). */
export const QRIS_SIMULATOR_URL = "https://simulator.sandbox.midtrans.com/v2/qris/index";

export const isMidtransConfigured = () => Boolean(SERVER_KEY);

export type OrderStatus = "pending" | "paid" | "expired" | "failed";

export interface ChargeInput {
  orderId: string;
  amount: number;
  itemName: string;
  itemId: string;
  email?: string | null;
  name?: string | null;
}

export interface Charge {
  transactionId: string;
  qrUrl: string;
  /** Opens the GoPay app on a phone (GoPay charges only). */
  deeplinkUrl: string | null;
  expiresAt: string;
}

export class MidtransError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

/** Request body for a GoPay or QRIS charge. gross_amount equals the single item's price. */
export function chargeBody(input: ChargeInput, method: PaymentMethod = PAYMENT_METHOD) {
  return {
    payment_type: method,
    transaction_details: { order_id: input.orderId, gross_amount: input.amount },
    item_details: [{ id: input.itemId, price: input.amount, quantity: 1, name: input.itemName.slice(0, 50) }],
    customer_details: {
      ...(input.name ? { first_name: input.name.slice(0, 50) } : {}),
      ...(input.email ? { email: input.email } : {}),
    },
    ...(method === "qris" ? { qris: { acquirer: "gopay" } } : { gopay: { enable_callback: false } }),
    custom_expiry: { expiry_duration: QR_EXPIRY_MINUTES, unit: "minute" },
  };
}

interface ChargeResponse {
  status_code?: string;
  status_message?: string;
  transaction_id?: string;
  actions?: { name: string; url: string }[];
  expiry_time?: string;
}

/** Reads the QR image URL and expiry from a charge response. Midtrans times are WIB (GMT+7). */
export function parseCharge(res: ChargeResponse, now = Date.now()): Charge {
  if (!res.status_code?.startsWith("2") || !res.transaction_id) {
    throw new MidtransError(res.status_message || "Midtrans menolak transaksi", Number(res.status_code) || undefined);
  }
  const action = res.actions?.find((a) => a.name === "generate-qr-code") ?? res.actions?.find((a) => a.name.startsWith("generate-qr-code"));
  if (!action) throw new MidtransError("Midtrans tidak mengirim kode QR");
  const deeplinkUrl = res.actions?.find((a) => a.name === "deeplink-redirect")?.url ?? null;
  const expiresAt = res.expiry_time
    ? new Date(`${res.expiry_time.replace(" ", "T")}+07:00`).toISOString()
    : new Date(now + QR_EXPIRY_MINUTES * 60_000).toISOString();
  return { transactionId: res.transaction_id, qrUrl: action.url, deeplinkUrl, expiresAt };
}

/** Our order status for a Midtrans transaction status. */
export function toOrderStatus(transactionStatus?: string, fraudStatus?: string): OrderStatus {
  switch (transactionStatus) {
    case "settlement":
      return "paid";
    case "capture":
      return !fraudStatus || fraudStatus === "accept" ? "paid" : "pending";
    case "expire":
      return "expired";
    case "deny":
    case "cancel":
    case "failure":
      return "failed";
    default:
      return "pending";
  }
}

/** Checks a notification's signature_key: SHA512(order_id + status_code + gross_amount + Signature Secret Key). */
export function verifySignature(
  n: { order_id?: unknown; status_code?: unknown; gross_amount?: unknown; signature_key?: unknown },
  serverKey = SIGNATURE_KEY,
): boolean {
  const text = (v: unknown): v is string => typeof v === "string" && v.length > 0;
  if (!serverKey || !text(n.order_id) || !text(n.status_code) || !text(n.gross_amount) || !text(n.signature_key)) return false;
  const expected = createHash("sha512").update(`${n.order_id}${n.status_code}${n.gross_amount}${serverKey}`).digest("hex");
  const given = n.signature_key.toLowerCase();
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  if (!SERVER_KEY) throw new MidtransError("Midtrans belum dikonfigurasi", 503);
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${SERVER_KEY}:`).toString("base64")}`,
    },
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as T & { status_message?: string };
  if (!res.ok) throw new MidtransError(body.status_message || `Midtrans HTTP ${res.status}`, res.status);
  return body;
}

export async function createCharge(input: ChargeInput): Promise<Charge> {
  return parseCharge(await call<ChargeResponse>("/v2/charge", { method: "POST", body: JSON.stringify(chargeBody(input)) }));
}

export interface TransactionStatus {
  status_code?: string;
  transaction_id?: string;
  transaction_status?: string;
  fraud_status?: string;
  gross_amount?: string;
}

/** The transaction's current status straight from Midtrans (null when Midtrans doesn't know the order). */
export async function getTransactionStatus(orderId: string): Promise<TransactionStatus | null> {
  const s = await call<TransactionStatus>(`/v2/${encodeURIComponent(orderId)}/status`);
  return s.status_code === "404" ? null : s;
}
