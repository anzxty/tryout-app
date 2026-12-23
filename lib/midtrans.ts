import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Midtrans payments: its hosted payment page (Snap, the default) or our own QR (Core API: GoPay or QRIS).
 * Server code only: it reads MIDTRANS_SERVER_KEY.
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
    api: PAYMENT_METHOD === "snap" ? SNAP_URL : BASE_URL,
    serverKey: keyKind(SERVER_KEY),
    signatureKey: isSignatureKeySet() ? "set" : "not set (uses server key)",
    trimmed: ["MIDTRANS_SERVER_KEY", "MIDTRANS_SIGNATURE_KEY", "MIDTRANS_IS_PRODUCTION"].filter((n) => raw(n) !== raw(n).trim()),
  };
}
export const MIDTRANS_IS_PRODUCTION = (process.env.MIDTRANS_IS_PRODUCTION ?? "").trim().toLowerCase() === "true";
const BASE_URL = MIDTRANS_IS_PRODUCTION ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
const SNAP_URL = MIDTRANS_IS_PRODUCTION ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";

/** Our own QR through Core API. */
export type QrMethod = "gopay" | "qris";
export type PaymentMethod = "snap" | QrMethod;

/**
 * snap (default): Midtrans' payment page. On a computer we show a QR that opens it on the phone, where
 * GoPay works through the app link; bank transfer works on any device.
 * gopay / qris: our own QR. In production both need Core API activated at Midtrans, and the QR needs
 * GoPay Dynamic QRIS active.
 */
export function paymentMethod(value: string | undefined): PaymentMethod {
  const v = (value ?? "").trim().toLowerCase();
  return v === "gopay" || v === "qris" ? v : "snap";
}
export const PAYMENT_METHOD = paymentMethod(process.env.MIDTRANS_PAYMENT_METHOD);

/** Minutes Midtrans' payment page stays payable: long enough for a bank transfer. */
export const PAGE_EXPIRY_MINUTES = 60;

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

/**
 * A name Midtrans accepts: letters, digits and simple punctuation, at most 50 characters. Its firewall
 * refuses the whole request when a name contains something like "<script>".
 */
export function buyerName(name: unknown): string {
  if (typeof name !== "string") return "";
  const clean = name.replace(/[^\p{L}\p{M}\p{N} .,'’-]+/gu, " ").replace(/\s+/g, " ").trim();
  return Array.from(clean).slice(0, 50).join("").trim();
}

/** Request body for a GoPay or QRIS charge. gross_amount equals the single item's price. */
export function chargeBody(input: ChargeInput, method: QrMethod) {
  const name = buyerName(input.name);
  return {
    payment_type: method,
    transaction_details: { order_id: input.orderId, gross_amount: input.amount },
    item_details: [{ id: input.itemId, price: input.amount, quantity: 1, name: input.itemName.slice(0, 50) }],
    customer_details: {
      ...(name ? { first_name: name } : {}),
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

async function call<T>(path: string, init?: RequestInit, base = BASE_URL): Promise<T> {
  if (!SERVER_KEY) throw new MidtransError("Midtrans belum dikonfigurasi", 503);
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${SERVER_KEY}:`).toString("base64")}`,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await res.json().catch(() => ({}))) as T & { status_message?: string; error_messages?: string[] };
  if (!res.ok) throw new MidtransError(body.status_message || body.error_messages?.join("; ") || `Midtrans HTTP ${res.status}`, res.status);
  return body;
}

export async function createCharge(input: ChargeInput, method: QrMethod): Promise<Charge> {
  return parseCharge(await call<ChargeResponse>("/v2/charge", { method: "POST", body: JSON.stringify(chargeBody(input, method)) }));
}

/** Midtrans wants WIB (GMT+7) as "YYYY-MM-DD HH:MM:SS +0700". */
const wib = (ms: number) => `${new Date(ms + 7 * 3_600_000).toISOString().slice(0, 19).replace("T", " ")} +0700`;

/**
 * Request body for a payment page. No enabled_payments: the page shows the methods switched on in
 * Midtrans → Settings → Snap Checkout. finishUrl is where the buyer lands afterwards.
 */
export function payPageBody(input: ChargeInput, finishUrl: string, now = Date.now()) {
  const { transaction_details, item_details, customer_details } = chargeBody(input, "gopay");
  return {
    transaction_details,
    item_details,
    customer_details,
    gopay: { enable_callback: true, callback_url: finishUrl },
    callbacks: { finish: finishUrl },
    // start_time: without it the time only starts once a method is chosen, later than our countdown.
    expiry: { start_time: wib(now), duration: PAGE_EXPIRY_MINUTES, unit: "minute" },
    page_expiry: { duration: PAGE_EXPIRY_MINUTES, unit: "minute" },
  };
}

/** Creates Midtrans' payment page for an order. Midtrans has no transaction yet: that starts when the buyer picks a method. */
export async function createPayPage(input: ChargeInput, finishUrl: string): Promise<{ payUrl: string; expiresAt: string }> {
  const now = Date.now();
  const res = await call<{ redirect_url?: string }>(
    "/snap/v1/transactions",
    { method: "POST", body: JSON.stringify(payPageBody(input, finishUrl, now)) },
    SNAP_URL,
  );
  if (!res.redirect_url) throw new MidtransError("Midtrans tidak mengirim halaman pembayaran");
  return { payUrl: res.redirect_url, expiresAt: new Date(now + PAGE_EXPIRY_MINUTES * 60_000).toISOString() };
}

/** Whether a stored link is a payment page of the environment (sandbox or production) we run in. */
export const isPayPageUrl = (url: string | null | undefined): url is string => Boolean(url?.startsWith(`${SNAP_URL}/`));

/** Closes a payment page so it can no longer be paid. False when Midtrans refuses. */
export async function cancelPayPage(payUrl: string): Promise<boolean> {
  const token = new URL(payUrl).pathname.split("/").filter(Boolean).pop() ?? "";
  try {
    await call(`/snap/v1/transactions/${encodeURIComponent(token)}/cancel`, { method: "POST", body: "{}" }, SNAP_URL);
    return true;
  } catch (e) {
    // 404: Midtrans has no such page (any more). 408: it already expired or was cancelled.
    if (e instanceof MidtransError && (e.status === 404 || e.status === 408)) return true;
    console.warn("Midtrans page not cancelled", e instanceof MidtransError ? { status: e.status, message: e.message } : e);
    return false;
  }
}

/** Cancels a payment the buyer started (method picked, not paid). False when Midtrans refuses, for example because it was just paid. */
export async function cancelTransaction(orderId: string): Promise<boolean> {
  try {
    const r = await call<{ status_code?: string }>(`/v2/${encodeURIComponent(orderId)}/cancel`, { method: "POST", body: "{}" });
    return r.status_code === "200";
  } catch (e) {
    const status = e instanceof MidtransError ? e.status : undefined;
    console.warn("Midtrans payment not cancelled", {
      order_id: orderId,
      status,
      ...(status === 403 ? { hint: "the Server Key has no permission to cancel (Midtrans → Settings → Access Keys)" } : {}),
    });
    return false;
  }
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
  try {
    const s = await call<TransactionStatus>(`/v2/${encodeURIComponent(orderId)}/status`);
    return s.status_code === "404" ? null : s;
  } catch (e) {
    // Normal for a payment page nobody has chosen a method on yet.
    if (e instanceof MidtransError && e.status === 404) return null;
    throw e;
  }
}
