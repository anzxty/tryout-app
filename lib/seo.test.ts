import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { jsonLd, pageMetadata } from "./seo";
import { PUBLIC_PAGES } from "./site";
import { PROTECTED_PREFIXES } from "./supabase/config";

describe("SEO", () => {
  it("lists only public pages that exist", () => {
    for (const { path } of PUBLIC_PAGES) {
      expect(existsSync(`app${path === "/" ? "" : path}/page.tsx`), path).toBe(true);
      expect(PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`)), path).toBe(false);
    }
  });
  it("gives each page its own canonical address and share preview", () => {
    const m = pageMetadata({ title: "Judul", description: "Isi", path: "/x" });
    expect(m).toMatchObject({ title: "Judul | TryoutApp", alternates: { canonical: "/x" }, openGraph: { url: "/x", description: "Isi" } });
  });
  it("cannot be closed early by text in structured data", () => {
    expect(jsonLd({ name: "</script><script>" })).not.toContain("<");
  });
});
