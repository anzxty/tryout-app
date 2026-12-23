import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deliver, receiptContent, type Receipt } from "./receipt-email";

const base: Receipt = {
  orderId: "d0e31174-0000-4000-8000-000000000000",
  name: "Budi Santoso",
  item: "plan",
  plan: "lengkap",
  tryout: null,
  amount: 100_000,
  paidAt: "2026-12-23T18:05:00Z",
  sandbox: false,
};

describe("receiptContent", () => {
  it("describes a plan purchase, with the time in WIB", () => {
    const c = receiptContent(base);
    expect(c.subject).toBe("Pembayaran diterima: Paket Lengkap");
    expect(c.text).toContain("Halo Budi, terima kasih! Paket Lengkap sudah aktif");
    expect(c.text).toMatch(/Total: Rp\s?100\.000/);
    expect(c.text).toContain("No. pesanan: D0E31174");
    expect(c.text).toMatch(/Dibayar: 24 Desember 2026, 01[.:]05 WIB/);
    expect(c.html).toContain('href="https://tryoutapp.id/dashboard"');
  });

  it("links straight to the set a Soal tambahan purchase opened", () => {
    const c = receiptContent({ ...base, item: "tryout_tambahan", plan: null, amount: 15_000, tryout: { id: "skd-14", title: "Tryout SKD #14" } });
    expect(c.subject).toBe("Pembayaran diterima: Soal tambahan");
    expect(c.text).toContain("Mulai Tryout SKD #14: https://tryoutapp.id/tryout/skd-14");
  });

  it("says so when the next set is not published yet", () => {
    const c = receiptContent({ ...base, item: "tryout_tambahan", plan: null, tryout: null });
    expect(c.text).toContain("akan otomatis terbuka");
    expect(c.text).toContain("https://tryoutapp.id/dashboard");
  });

  it("cannot be used to put links or code in the email through the name", () => {
    const c = receiptContent({ ...base, name: '<img/src=x> "x"' });
    expect(c.html).not.toContain("<img/src=x>");
    expect(c.html).toContain("&#60;img/src=x&#62;");
    expect(receiptContent({ ...base, name: "n".repeat(500) }).text).not.toContain("n".repeat(31));
    expect(receiptContent({ ...base, name: null }).text).toContain("\nTerima kasih! Paket");
  });

  it("marks Sandbox payments", () => {
    expect(receiptContent({ ...base, sandbox: true }).subject).toMatch(/^\[Uji coba\]/);
  });
});

describe("deliver", () => {
  const content = { subject: "s", html: "h", text: "t" };
  const answer = (status: number, body: object = {}) => new Response(JSON.stringify(body), { status });
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("RESEND_API_KEY", " re_test ");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sends with the order as the once-only key", async () => {
    fetchMock.mockResolvedValue(answer(200, { id: "1" }));
    expect(await deliver("a@example.com", "o1", content, [0, 0])).toBe(true);
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers["Idempotency-Key"]).toBe("receipt-o1");
    expect(init.headers.Authorization).toBe("Bearer re_test");
    expect(JSON.parse(init.body)).toMatchObject({ to: ["a@example.com"], reply_to: "support@tryoutapp.id" });
  });

  it("tries again when Resend is down or busy, then gives up", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce(answer(429)).mockResolvedValueOnce(answer(200));
    expect(await deliver("a@example.com", "o1", content, [0, 0])).toBe(true);
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => answer(500));
    expect(await deliver("a@example.com", "o1", content, [0, 0])).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not repeat a refused email and never logs the address", async () => {
    fetchMock.mockResolvedValue(answer(403, { name: "invalid_api_key", message: "API key is invalid" }));
    expect(await deliver("a@example.com", "o1", content, [0, 0])).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("a@example.com");
  });

  it("does nothing without a key", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    expect(await deliver("a@example.com", "o1", content, [0, 0])).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
