import type { Option, OptionLabel, Subtes } from "./types";

/**
 * Columns of the question-bank spreadsheet (/dashboard/bank-soal). One row = one question.
 * TWK/TIU: fill `kunci` (A–E), leave poin_* empty.
 * TKP: fill poin_a–poin_e with 1–5 (each value once), leave `kunci` empty.
 */
export const IMPORT_COLUMNS = [
  "subtes",
  "subtopik",
  "soal",
  "opsi_a",
  "opsi_b",
  "opsi_c",
  "opsi_d",
  "opsi_e",
  "kunci",
  "poin_a",
  "poin_b",
  "poin_c",
  "poin_d",
  "poin_e",
  "pembahasan",
  "cara_cepat",
  "gambar_url",
] as const;

export type ImportColumn = (typeof IMPORT_COLUMNS)[number];
const LABELS: OptionLabel[] = ["A", "B", "C", "D", "E"];

/** Shape sent to the import_questions database function. */
export interface ImportRow {
  row: number;
  subtes: Subtes;
  subtopic: string;
  stem: string;
  options: Option[];
  correct: OptionLabel | null;
  explanation: string;
  quick_tip: string;
  image_url: string | null;
}

export interface ImportError {
  row: number;
  message: string;
}

export interface ParseResult {
  rows: ImportRow[];
  errors: ImportError[];
  /** Columns from IMPORT_COLUMNS that the file is missing. */
  missingColumns: string[];
}

/** Image files a ZIP upload may contain, and the size limit of the question-images bucket. */
export const IMAGE_FILE = /\.(png|jpe?g|webp)$/i;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const imageKey = (name: string) => name.trim().toLowerCase();

/** gambar_url that names a file in the ZIP (not a link). */
export const isImageFileName = (v: string) => !/[\\/]/.test(v) && IMAGE_FILE.test(v);

const clean = (v: unknown) => (v == null ? "" : String(v).replace(/\r\n/g, "\n").trim());
const normaliseHeader = (h: string) => h.trim().toLowerCase().replace(/[\s-]+/g, "_");

/**
 * Validates spreadsheet rows. `records` are objects keyed by the header row (as SheetJS
 * sheet_to_json returns them); the first record is spreadsheet row 2.
 * Fully empty rows are skipped. Nothing should be saved unless `errors` is empty.
 *
 * `gambar_url` is either an https:// link or the file name of an image in the uploaded ZIP.
 * `images` holds the ZIP's images by lowercase file name; leave it out for a plain spreadsheet.
 * Rows that name a file keep the file name in image_url; it is swapped for the stored URL on save.
 */
export function parseQuestionRows(
  records: Record<string, unknown>[],
  images?: ReadonlyMap<string, { size: number }>,
): ParseResult {
  const errors: ImportError[] = [];
  const rows: ImportRow[] = [];

  const headers = new Set(records.flatMap((r) => Object.keys(r).map(normaliseHeader)));
  const required: ImportColumn[] = ["subtes", "subtopik", "soal", "opsi_a", "opsi_b", "opsi_c", "opsi_d", "opsi_e", "kunci", "pembahasan"];
  const missingColumns = records.length ? required.filter((c) => !headers.has(c)) : [];
  if (missingColumns.length) return { rows, errors, missingColumns };

  records.forEach((raw, i) => {
    const rowNo = i + 2;
    const r = {} as Record<ImportColumn, string>;
    for (const [k, v] of Object.entries(raw)) {
      const key = normaliseHeader(k) as ImportColumn;
      if ((IMPORT_COLUMNS as readonly string[]).includes(key)) r[key] = clean(v);
    }
    for (const c of IMPORT_COLUMNS) r[c] ??= "";
    if (IMPORT_COLUMNS.every((c) => !r[c])) return; // empty row

    const problems: string[] = [];
    const subtes = r.subtes.toUpperCase() as Subtes;
    if (!["TWK", "TIU", "TKP"].includes(subtes)) problems.push("subtes harus TWK, TIU, atau TKP");
    if (!r.subtopik) problems.push("subtopik kosong");
    if (!r.soal) problems.push("soal kosong");
    const emptyOpts = LABELS.filter((l) => !r[`opsi_${l.toLowerCase()}` as ImportColumn]);
    if (emptyOpts.length) problems.push(`opsi ${emptyOpts.join(", ")} kosong`);
    if (!r.pembahasan) problems.push("pembahasan kosong");

    const pointCells = LABELS.map((l) => r[`poin_${l.toLowerCase()}` as ImportColumn]);
    let correct: OptionLabel | null = null;
    let points: number[] | null = null;

    if (subtes === "TKP") {
      if (r.kunci) problems.push("TKP tidak memakai kunci, isi poin_a–poin_e");
      const nums = pointCells.map((p) => Number(p));
      if (pointCells.some((p) => !p) || nums.some((n) => !Number.isInteger(n) || n < 1 || n > 5)) {
        problems.push("poin_a–poin_e harus diisi angka 1–5");
      } else if ([...nums].sort().join() !== "1,2,3,4,5") {
        problems.push("poin_a–poin_e harus memakai 1, 2, 3, 4, 5 masing-masing sekali");
      } else {
        points = nums;
      }
    } else if (subtes === "TWK" || subtes === "TIU") {
      const k = r.kunci.toUpperCase();
      if (!LABELS.includes(k as OptionLabel)) problems.push("kunci harus A, B, C, D, atau E");
      else correct = k as OptionLabel;
      if (pointCells.some(Boolean)) problems.push("poin_a–poin_e hanya untuk TKP, kosongkan");
    }

    if (r.gambar_url && !/^https:\/\/\S+$/i.test(r.gambar_url)) {
      if (!isImageFileName(r.gambar_url)) {
        problems.push("gambar_url harus nama file gambar (.png, .jpg, .webp) tanpa folder, atau link https://");
      } else if (!images) {
        problems.push(`gambar ${r.gambar_url}: unggah ZIP berisi file Excel ini dan folder gambarnya`);
      } else {
        const img = images.get(imageKey(r.gambar_url));
        if (!img) problems.push(`gambar ${r.gambar_url} tidak ada di ZIP`);
        else if (img.size > MAX_IMAGE_BYTES) problems.push(`gambar ${r.gambar_url} lebih dari 2 MB`);
      }
    }

    if (problems.length) {
      errors.push({ row: rowNo, message: problems.join("; ") });
      return;
    }

    rows.push({
      row: rowNo,
      subtes,
      subtopic: r.subtopik,
      stem: r.soal,
      options: LABELS.map((label, j) => {
        const text = r[`opsi_${label.toLowerCase()}` as ImportColumn];
        return points ? { label, text, points: points[j] } : { label, text };
      }),
      correct,
      explanation: r.pembahasan,
      quick_tip: r.cara_cepat,
      image_url: r.gambar_url || null,
    });
  });

  // Same question twice in the file (the database also checks against the bank). Questions with an
  // image differ by their image too: figural questions often share the text and "Gambar A–E" options.
  const seen = new Map<string, number>();
  for (const q of rows) {
    const key = [q.stem, ...q.options.map((o) => o.text), q.image_url ?? ""].join("|").toLowerCase().replace(/\s+/g, " ");
    const first = seen.get(key);
    if (first) errors.push({ row: q.row, message: `soal sama dengan baris ${first}` });
    else seen.set(key, q.row);
  }

  errors.sort((a, b) => a.row - b.row);
  return { rows, errors, missingColumns };
}

/** Example rows for the downloadable template. */
export const TEMPLATE_EXAMPLES: Record<ImportColumn, string | number>[] = [
  {
    subtes: "TWK",
    subtopik: "Pancasila",
    soal: "Nilai musyawarah untuk mufakat terkandung dalam Pancasila sila ke-…",
    opsi_a: "Pertama",
    opsi_b: "Kedua",
    opsi_c: "Ketiga",
    opsi_d: "Keempat",
    opsi_e: "Kelima",
    kunci: "D",
    poin_a: "",
    poin_b: "",
    poin_c: "",
    poin_d: "",
    poin_e: "",
    pembahasan: "Sila keempat menekankan permusyawaratan/perwakilan.",
    cara_cepat: "Musyawarah, mufakat, rapat → sila ke-4.",
    gambar_url: "",
  },
  {
    subtes: "TIU",
    subtopik: "Deret Angka",
    soal: "3, 6, 12, 24, …",
    opsi_a: "30",
    opsi_b: "36",
    opsi_c: "42",
    opsi_d: "48",
    opsi_e: "52",
    kunci: "D",
    poin_a: "",
    poin_b: "",
    poin_c: "",
    poin_d: "",
    poin_e: "",
    pembahasan: "Setiap suku dikali 2: 24 × 2 = 48.",
    cara_cepat: "Bagi suku berurutan: rasionya tetap 2.",
    gambar_url: "",
  },
  {
    subtes: "TKP",
    subtopik: "Pelayanan Publik",
    soal: "Seorang warga marah karena berkasnya belum selesai. Sikap Anda…",
    opsi_a: "Meminta warga menunggu tanpa penjelasan",
    opsi_b: "Mendengarkan keluhannya, mengecek status berkas, dan memberi kepastian waktu",
    opsi_c: "Menyerahkan ke rekan lain",
    opsi_d: "Meminta maaf dan menjelaskan prosedur",
    opsi_e: "Mengabaikan karena sedang sibuk",
    kunci: "",
    poin_a: 2,
    poin_b: 5,
    poin_c: 3,
    poin_d: 4,
    poin_e: 1,
    pembahasan: "Pelayanan terbaik: empati, cek langsung, beri kepastian.",
    cara_cepat: "Nilai 5 = tanggap + solusi + kepastian.",
    gambar_url: "",
  },
];
