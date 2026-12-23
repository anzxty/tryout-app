import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MidtransError, chargeBody, parseCharge, payPageBody, paymentMethod, toOrderStatus, verifySignature } from "./midtrans";

const KEY = "SB-Mid-server-TEST";
const sign = (order: string, code: string, amount: string) =>
  createHash("sha512").update(`${order}${code}${amount}${KEY}`).digest("hex");

describe("verifySignature", () => {
  const n = { order_id: "a1b2", status_code: "200", gross_amount: "50000.00" };

  it("accepts Midtrans' signature", () => {
    expect(verifySignature({ ...n, signature_key: sign("a1b2", "200", "50000.00") }, KEY)).toBe(true);
  });

  it("rejects a changed amount, status or key", () => {
    const sig = sign("a1b2", "200", "50000.00");
    expect(verifySignature({ ...n, gross_amount: "1.00", signature_key: sig }, KEY)).toBe(false);
    expect(verifySignature({ ...n, status_code: "201", signature_key: sig }, KEY)).toBe(false);
    expect(verifySignature({ ...n, signature_key: sig }, "other-key")).toBe(false);
    expect(verifySignature({ ...n, signature_key: "" }, KEY)).toBe(false);
    expect(verifySignature({ ...n, signature_key: sig }, "")).toBe(false);
  });

  it("rejects fields that are not text instead of crashing", () => {
    expect(verifySignature({ ...n, signature_key: 123 }, KEY)).toBe(false);
    expect(verifySignature({ ...n, order_id: { x: 1 }, signature_key: "ab" }, KEY)).toBe(false);
    expect(verifySignature({ order_id: 1, status_code: 200, gross_amount: 1, signature_key: [] }, KEY)).toBe(false);
  });
});

describe("toOrderStatus", () => {
  it("maps Midtrans statuses", () => {
    expect(toOrderStatus("settlement")).toBe("paid");
    expect(toOrderStatus("capture", "accept")).toBe("paid");
    expect(toOrderStatus("capture", "challenge")).toBe("pending");
    expect(toOrderStatus("pending")).toBe("pending");
    expect(toOrderStatus("expire")).toBe("expired");
    expect(toOrderStatus("deny")).toBe("failed");
    expect(toOrderStatus("cancel")).toBe("failed");
    expect(toOrderStatus(undefined)).toBe("pending");
  });
});

describe("chargeBody", () => {
  const input = { orderId: "o1", amount: 15000, itemId: "tryout_tambahan", itemName: "Soal tambahan", email: "a@b.id" };

  it("builds a GoPay charge", () => {
    const body = chargeBody(input, "gopay");
    expect(body.payment_type).toBe("gopay");
    expect(body).toMatchObject({ gopay: { enable_callback: false } });
    expect(body).not.toHaveProperty("qris");
  });

  it("builds a QRIS charge whose total equals the item price", () => {
    const body = chargeBody(input, "qris");
    expect(body.payment_type).toBe("qris");
    expect(body).toMatchObject({ qris: { acquirer: "gopay" } });
    expect(body.transaction_details).toEqual({ order_id: "o1", gross_amount: 15000 });
    expect(body.item_details).toEqual([{ id: "tryout_tambahan", price: 15000, quantity: 1, name: "Soal tambahan" }]);
    expect(body.customer_details).toEqual({ email: "a@b.id" });
    expect(body.custom_expiry).toEqual({ expiry_duration: 15, unit: "minute" });
  });
});

describe("payPageBody", () => {
  it("charges the order's price and closes together with our countdown", () => {
    const body = payPageBody(
      { orderId: "o1", amount: 15000, itemId: "tryout-tambahan", itemName: "Soal tambahan" },
      "https://tryoutapp.id/pembayaran/selesai",
      Date.UTC(2026, 11, 23, 18, 30, 5),
    );
    expect(body.transaction_details).toEqual({ order_id: "o1", gross_amount: 15000 });
    expect(body.expiry).toEqual({ start_time: "2026-12-24 01:30:05 +0700", duration: 60, unit: "minute" });
    expect(body.callbacks.finish).toBe("https://tryoutapp.id/pembayaran/selesai");
    expect(body).not.toHaveProperty("enabled_payments");
  });
});

describe("paymentMethod", () => {
  it("uses Midtrans' payment page unless our own QR is switched on", () => {
    expect(paymentMethod(undefined)).toBe("snap");
    expect(paymentMethod("something else")).toBe("snap");
    expect(paymentMethod(" QRIS ")).toBe("qris");
    expect(paymentMethod("gopay")).toBe("gopay");
  });
});

describe("parseCharge", () => {
  const ok = {
    status_code: "201",
    transaction_id: "tx-1",
    actions: [
      { name: "generate-qr-code-v2", url: "https://api.sandbox.midtrans.com/v4/qris/x/qr-code" },
      { name: "generate-qr-code", url: "https://api.sandbox.midtrans.com/v2/qris/x/qr-code" },
    ],
  };

  it("takes the plain QR image and Midtrans' expiry (WIB)", () => {
    const c = parseCharge({ ...ok, expiry_time: "2026-12-08 10:15:00" });
    expect(c).toEqual({
      transactionId: "tx-1",
      qrUrl: "https://api.sandbox.midtrans.com/v2/qris/x/qr-code",
      deeplinkUrl: null,
      expiresAt: "2026-12-08T03:15:00.000Z",
    });
  });

  it("keeps GoPay's app link", () => {
    const c = parseCharge({ ...ok, actions: [...ok.actions, { name: "deeplink-redirect", url: "gojek://gopay/merchanttransfer?tref=x" }] });
    expect(c.deeplinkUrl).toBe("gojek://gopay/merchanttransfer?tref=x");
  });

  it("falls back to 15 minutes when Midtrans sends no expiry", () => {
    expect(parseCharge(ok, Date.UTC(2026, 0, 1)).expiresAt).toBe("2026-01-01T00:15:00.000Z");
  });

  it("throws on a refused charge", () => {
    expect(() => parseCharge({ status_code: "401", status_message: "Unknown merchant server_key" })).toThrow(MidtransError);
  });
});

describe("keyKind", () => {
  it("tells key kinds apart without needing the key", async () => {
    const { keyKind } = await import("./midtrans");
    expect(keyKind("")).toBe("missing");
    expect(keyKind("SB-Mid-server-abc")).toBe("sandbox");
    expect(keyKind("Mid-server-abc")).toBe("production (legacy)");
    expect(keyKind("xyz123")).toBe("other format");
  });
});

describe("buyerName", () => {
  it("keeps real names and drops what Midtrans' firewall refuses", async () => {
    const { buyerName } = await import("./midtrans");
    expect(buyerName("José O'Neil-Śmith, S.H.")).toBe("José O'Neil-Śmith, S.H.");
    expect(buyerName("<script>alert(1)</script> 🚀")).toBe("script alert 1 script");
    expect(buyerName("n".repeat(300))).toHaveLength(50);
    expect(buyerName({ a: 1 })).toBe("");
  });
});
