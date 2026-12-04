"use client";

import { EXAM_FORMAT } from "./exam-format";
import { IMPORT_COLUMNS, TEMPLATE_EXAMPLES } from "./question-import";

/** SheetJS is loaded only when the admin downloads or uploads a file. */
const loadXlsx = () => import("xlsx");

export async function downloadTemplate(): Promise<void> {
  const XLSX = await loadXlsx();
  const wb = XLSX.utils.book_new();

  const soal = XLSX.utils.json_to_sheet(TEMPLATE_EXAMPLES, { header: [...IMPORT_COLUMNS] });
  soal["!cols"] = IMPORT_COLUMNS.map((c) => ({ wch: c === "soal" || c === "pembahasan" ? 50 : c.startsWith("opsi") || c === "cara_cepat" ? 28 : 10 }));
  XLSX.utils.book_append_sheet(wb, soal, "Soal");

  const help = XLSX.utils.aoa_to_sheet([
    ["Petunjuk pengisian bank soal"],
    [],
    ["Satu baris = satu soal. Jangan ubah nama kolom di baris pertama sheet \"Soal\". Hapus 3 baris contoh sebelum mengunggah."],
    ["subtes", "TWK, TIU, atau TKP"],
    ["subtopik", "Materi, mis. Pancasila, Deret Angka, Pelayanan Publik. Dipakai agar satu tryout berisi materi yang beragam."],
    ["soal", "Teks soal. Boleh beberapa baris (Alt+Enter di Excel)."],
    ["opsi_a – opsi_e", "Kelima pilihan jawaban wajib diisi."],
    ["kunci", "TWK/TIU: huruf jawaban benar (A–E). TKP: kosongkan."],
    ["poin_a – poin_e", "TKP saja: nilai 1–5 untuk setiap pilihan, masing-masing angka dipakai sekali. TWK/TIU: kosongkan."],
    ["pembahasan", "Wajib. Muncul di halaman hasil."],
    ["cara_cepat", "Opsional. Trik menjawab cepat."],
    ["gambar_url", "Opsional. Nama file gambar (mis. tiu_figural_01.png) jika mengunggah ZIP, atau link gambar https://."],
    [],
    ["Soal bergambar", "Masukkan file Excel ini dan semua gambarnya (.png, .jpg, .webp, maks. 2 MB per gambar, mis. dalam folder gambar/) ke satu file ZIP. Tulis nama file gambar di kolom gambar_url, lalu unggah ZIP-nya. Gambar disimpan otomatis."],
    [],
    [`Satu file = satu Tryout SKD: tepat ${EXAM_FORMAT.perSubtest.TWK} TWK, ${EXAM_FORMAT.perSubtest.TIU} TIU, ${EXAM_FORMAT.perSubtest.TKP} TKP. Soal tampil sesuai urutan baris (TWK, lalu TIU, lalu TKP). Soal yang sudah ada di tryout lain ditolak.`],
    ["Google Sheets: File → Download → Microsoft Excel (.xlsx) atau CSV, lalu unggah filenya."],
  ]);
  help["!cols"] = [{ wch: 18 }, { wch: 110 }];
  XLSX.utils.book_append_sheet(wb, help, "Petunjuk");

  XLSX.writeFile(wb, "template-bank-soal.xlsx");
}

/** Reads the "Soal" sheet (or the first sheet) of an .xlsx/.xls/.csv file into row objects. */
export async function readSheet(source: Blob | ArrayBuffer | Uint8Array): Promise<Record<string, unknown>[]> {
  const XLSX = await loadXlsx();
  const data = source instanceof Blob ? await source.arrayBuffer() : source;
  const wb = XLSX.read(data, { type: "array" });
  const name = wb.SheetNames.find((n) => n.trim().toLowerCase() === "soal") ?? wb.SheetNames[0];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[name], { defval: "", raw: false, blankrows: true });
}
