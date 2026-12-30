/** Public address of the production site, used for canonical links, share previews, robots and sitemap. */
export const SITE_URL = "https://tryoutapp.id";

export interface Guide {
  path: string;
  /** Short name for links and breadcrumbs. */
  label: string;
  title: string;
  description: string;
  /** ISO dates: change `updated` whenever the content changes (shown on the page and in the sitemap). */
  published: string;
  updated: string;
}

/** Public articles, each aimed at something people search for before the SKD. */
export const GUIDES = {
  passingGrade: {
    path: "/passing-grade-skd-cpns-2026",
    label: "Passing grade SKD",
    title: "Passing Grade SKD CPNS 2026: TWK 65, TIU 80, TKP 166",
    description:
      "Nilai ambang batas SKD CPNS 2026 untuk formasi umum dan khusus, jumlah jawaban benar yang dibutuhkan, dan contoh cara menghitung skor.",
    published: "2026-12-30",
    updated: "2026-12-30",
  },
  materi: {
    path: "/materi-skd-cpns",
    label: "Materi dan contoh soal SKD",
    title: "Materi SKD CPNS 2026: Kisi-Kisi TWK, TIU, TKP dan Contoh Soal",
    description:
      "Kisi-kisi SKD CPNS 2026 untuk TWK, TIU, dan TKP, lengkap dengan jumlah soal, contoh soal beserta pembahasan, dan tips belajar per subtes.",
    published: "2026-12-30",
    updated: "2026-12-30",
  },
  jadwal: {
    path: "/jadwal-skd-cpns-2026",
    label: "Jadwal SKD",
    title: "Jadwal SKD CPNS 2026: Pelaksanaan 2–21 Februari 2027",
    description:
      "Jadwal SKD CPNS 2026 terbaru setelah pendaftaran diperpanjang: hasil administrasi, masa sanggah, pelaksanaan SKD, SKB, sampai pengumuman akhir.",
    published: "2026-12-30",
    updated: "2026-12-30",
  },
} satisfies Record<string, Guide>;

/** Pages search engines should list. Sign-in pages and everything behind them stay out. */
export const PUBLIC_PAGES: { path: string; updated?: string }[] = [
  { path: "/" },
  { path: "/daftar" },
  ...Object.values(GUIDES).map(({ path, updated }) => ({ path, updated })),
];
