import { EXAM_FORMAT } from "@/lib/exam-format";
import type { PlanId } from "@/lib/plan";

export interface Plan {
  id: PlanId;
  name: string;
  /** Price in rupiah, paid once. */
  price: number;
  description: string;
  /** Tryout SKD available in total (including the free #1). */
  tryouts: number;
  hasLatihan: boolean;
  popular?: boolean;
  features: string[];
  footnote: string;
}

const n = EXAM_FORMAT.questionsPerTryout;

export const PLANS: Plan[] = [
  {
    id: "gratis",
    name: "Gratis",
    price: 0,
    description: "Kenali format SKD dan ukur kemampuan awal kamu.",
    tryouts: 1,
    hasLatihan: false,
    features: [
      `1 Tryout SKD (${n} soal)`,
      "Skor per subtes & ambang batas",
      "Pembahasan + cara cepat",
      "Riwayat skor di dashboard",
    ],
    footnote: "Cukup daftar akun",
  },
  {
    id: "persiapan",
    name: "Persiapan",
    price: 50_000,
    description: "Latihan rutin dengan variasi soal yang berbeda.",
    tryouts: 6,
    hasLatihan: false,
    popular: true,
    features: [
      "Semua isi paket Gratis",
      "5 Tryout SKD tambahan (#2–#6)",
      "Variasi soal berbeda tiap tryout",
      "Pembahasan + cara cepat",
      "Analisis subtes yang lemah",
    ],
    footnote: "Akses sampai SKD 2026",
  },
  {
    id: "lengkap",
    name: "Lengkap",
    price: 100_000,
    description: "Persiapan maksimal sampai hari ujian.",
    tryouts: 13,
    hasLatihan: true,
    features: [
      "Semua isi paket Persiapan",
      "12 Tryout SKD tambahan (#2–#13)",
      "Latihan per kategori TWK, TIU, TKP",
      "Pembahasan + cara cepat",
      "Analisis subtes yang lemah",
    ],
    footnote: "Akses sampai SKD 2026",
  },
];

export function getPlan(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id)!;
}

export function formatRupiah(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}
