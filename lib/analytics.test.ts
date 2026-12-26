import { describe, expect, it } from "vitest";
import { analyticsItem, cleanReferrer, cleanUrl, isReportedPath } from "./analytics";

describe("cleanUrl", () => {
  it("drops order numbers, sign-in tokens and everything else personal", () => {
    expect(cleanUrl("https://tryoutapp.id/checkout/sukses?order=d0e31174&item=soal-tambahan")).toBe("https://tryoutapp.id/checkout/sukses");
    expect(cleanUrl("https://tryoutapp.id/auth/link?next=/x#access_token=abc")).toBe("https://tryoutapp.id/auth/link");
    expect(cleanUrl("https://tryoutapp.id/masuk?email=a@example.com")).toBe("https://tryoutapp.id/masuk");
  });
  it("keeps campaign tags", () => {
    expect(cleanUrl("https://tryoutapp.id/?utm_source=ig&email=a@example.com&utm_medium=bio")).toBe("https://tryoutapp.id/?utm_source=ig&utm_medium=bio");
  });
});

describe("cleanReferrer", () => {
  it("keeps only the site, and leaves Midtrans out", () => {
    expect(cleanReferrer("https://www.google.com/search?q=cpns")).toBe("https://www.google.com/");
    expect(cleanReferrer("https://app.midtrans.com/snap/v4/redirection/token")).toBe("");
    expect(cleanReferrer("https://notmidtrans.com/")).toBe("https://notmidtrans.com/");
    expect(cleanReferrer("")).toBe("");
  });
});

it("never reports sign-in links, the site gate or the question bank", () => {
  for (const p of ["/auth/link", "/akses", "/dashboard/bank-soal"]) expect(isReportedPath(p)).toBe(false);
  for (const p of ["/", "/dashboard", "/checkout/sukses"]) expect(isReportedPath(p)).toBe(true);
});

it("names what was bought", () => {
  expect(analyticsItem("plan", "lengkap", 100_000)).toEqual({ item_id: "paket-lengkap", item_name: "Paket Lengkap", price: 100_000, quantity: 1 });
  expect(analyticsItem("tryout_tambahan", null, 15_000).item_id).toBe("soal-tambahan");
});
