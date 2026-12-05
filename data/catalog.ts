import type { PlanId } from "@/lib/plan";
import { formatRupiah, getPlan } from "@/data/plans";
import type { Subtes } from "@/lib/types";

export interface CatalogItem {
  id: string;
  kind: "tryout" | "latihan";
  title: string;
  subtitle: string;
  minPlan: PlanId;
  /** True once the tryout is published in the question bank (the dashboard fills this in from the database). */
  available: boolean;
  href?: string;
  subtes?: Subtes;
  /** A Tryout tambahan the user bought: open whatever their plan. */
  owned?: boolean;
}

/** Tryout SKD #1 is free, #2–#6 come with Persiapan, #7–#13 with Lengkap. */
export const tryouts: CatalogItem[] = Array.from({ length: 13 }, (_, i) => {
  const no = i + 1;
  return {
    id: `skd-${no}`,
    kind: "tryout",
    title: `Tryout SKD #${no}`,
    subtitle: no === 1 ? "TWK · TIU · TKP" : "Variasi soal baru",
    minPlan: no === 1 ? "gratis" : no <= 6 ? "persiapan" : "lengkap",
    available: no === 1,
    href: no === 1 ? "/tryout" : `/tryout/skd-${no}`,
  };
});

export const latihan: CatalogItem[] = [
  { id: "latihan-twk", kind: "latihan", subtes: "TWK", title: "Latihan TWK", subtitle: "Pancasila, UUD 1945, NKRI, Bhinneka", minPlan: "lengkap", available: false, href: "/latihan/twk" },
  { id: "latihan-tiu", kind: "latihan", subtes: "TIU", title: "Latihan TIU", subtitle: "Verbal, numerik, figural", minPlan: "lengkap", available: false, href: "/latihan/tiu" },
  { id: "latihan-tkp", kind: "latihan", subtes: "TKP", title: "Latihan TKP", subtitle: "Pelayanan publik, jejaring kerja, dan lainnya", minPlan: "lengkap", available: false, href: "/latihan/tkp" },
];

/** Tryout SKD #14 and up are "Tryout tambahan": not part of any plan, bought one by one. */
export const EXTRA_TRYOUT_FROM = tryouts.length + 1;
export const EXTRA_TRYOUT_PRICE = 15_000;

/** "Paket Persiapan", or "Tryout tambahan · Rp 15.000" for #14 and up. */
export function tryoutTierLabel(n: number): string {
  return n >= EXTRA_TRYOUT_FROM ? `Tryout tambahan · ${formatRupiah(EXTRA_TRYOUT_PRICE)}` : `Paket ${getPlan(tryouts[n - 1].minPlan).name}`;
}
