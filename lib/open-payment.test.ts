import { beforeEach, describe, expect, it, vi } from "vitest";

const tx = vi.fn();
const cancelTransaction = vi.fn();
const cancelPayPage = vi.fn();
const rpc = vi.fn(async () => ({ error: null }));
const settle = vi.fn();
vi.mock("@/lib/midtrans", async (original) => ({ ...(await original<object>()), getTransactionStatus: tx, cancelTransaction, cancelPayPage }));
vi.mock("@/lib/payments-server", () => ({ settle }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));

const { closeOrder } = await import("./open-payment");
const order = { id: "o1", item: "plan" as const, plan: "persiapan" as const, amount: 50_000, qr_url: "https://app.sandbox.midtrans.com/snap/v4/redirection/t1", expires_at: null };

describe("closeOrder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tx.mockReset();
    cancelTransaction.mockResolvedValue(true);
    cancelPayPage.mockResolvedValue(true);
  });

  it("cancels a started payment and its page", async () => {
    tx.mockResolvedValueOnce({ transaction_status: "pending" }).mockResolvedValue({ transaction_status: "cancel" });
    expect(await closeOrder(order)).toBe("closed");
    expect(cancelTransaction).toHaveBeenCalledWith("o1");
    expect(cancelPayPage).toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("fulfil_order", expect.objectContaining({ p_status: "expired", p_provider_status: "closed" }));
  });

  it("counts the payment when it was paid while cancelling", async () => {
    tx.mockResolvedValueOnce({ transaction_status: "pending" }).mockResolvedValue({ transaction_status: "settlement" });
    cancelTransaction.mockResolvedValue(false);
    expect(await closeOrder(order)).toBe("paid");
    expect(settle).toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("stays open, page included, when Midtrans refuses to cancel", async () => {
    tx.mockResolvedValue({ transaction_status: "pending" });
    cancelTransaction.mockResolvedValue(false);
    expect(await closeOrder(order)).toBe("open");
    expect(cancelPayPage).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("stays open when a method was picked just before the page closed", async () => {
    tx.mockResolvedValueOnce(null).mockResolvedValue({ transaction_status: "pending" });
    expect(await closeOrder(order)).toBe("open");
    expect(rpc).not.toHaveBeenCalled();
  });
});
