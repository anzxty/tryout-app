import type { PlanId } from "@/lib/plan";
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
  { id: "latihan-twk", kind: "latihan", subtes: "TWK", title: "Latihan TWK", subtitle: "Pancasila, UUD 1945, NKRI, Bhinneka", minPlan: "lengkap", available: false },
  { id: "latihan-tiu", kind: "latihan", subtes: "TIU", title: "Latihan TIU", subtitle: "Verbal, numerik, figural", minPlan: "lengkap", available: false },
  { id: "latihan-tkp", kind: "latihan", subtes: "TKP", title: "Latihan TKP", subtitle: "Pelayanan publik, jejaring kerja, dan lainnya", minPlan: "lengkap", available: false },
];
