import { beforeEach, describe, expect, it, vi } from "vitest";

let order: { status: string; qr_url: string } | null = null;
const rpc = vi.fn();
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/receipt-email", () => ({ sendReceipt: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ rpc, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: order, error: null }) }) }) }) }),
}));

const { settle } = await import("./payments-server");
const PAGE = "https://app.sandbox.midtrans.com/snap/v4/redirection/t1";
const QR = "https://api.sandbox.midtrans.com/v2/qris/x/qr-code";

describe("settle", () => {
  beforeEach(() => {
    rpc.mockReset().mockImplementation(async (_: string, a: { p_status: string }) => ({ data: a.p_status, error: null }));
  });

  it("keeps a payment page open after a refusal: another method can still be tried", async () => {
    order = { status: "pending", qr_url: PAGE };
    expect(await settle("o1", { transaction_status: "deny" })).toBe("pending");
    expect(await settle("o1", { transaction_status: "cancel" })).toBe("pending");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("marks a refused QRIS code failed and a cancelled one closed", async () => {
    order = { status: "pending", qr_url: QR };
    expect(await settle("o1", { transaction_status: "deny" })).toBe("failed");
    expect(await settle("o1", { transaction_status: "cancel" })).toBe("expired");
    expect(rpc).toHaveBeenLastCalledWith("fulfil_order", expect.objectContaining({ p_status: "expired", p_provider_status: "closed" }));
  });

  it("settles a paid QRIS code with the amount Midtrans received", async () => {
    order = { status: "expired", qr_url: QR };
    expect(await settle("o1", { transaction_status: "settlement", gross_amount: "15000.00", transaction_id: "tx" })).toBe("paid");
    expect(rpc).toHaveBeenCalledWith("fulfil_order", expect.objectContaining({ p_status: "paid", p_amount: 15000, p_ref: "tx" }));
  });
});
