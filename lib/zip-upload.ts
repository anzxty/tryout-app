import { readSheet } from "./xlsx-template";
import { IMAGE_FILE, imageKey } from "./question-import";

/**
 * Bank Soal ZIP upload: one spreadsheet plus the images its `gambar_url` column names.
 * Images can sit in any folder of the ZIP; rows refer to them by file name only.
 */

const SHEET_FILE = /\.(xlsx|xls|csv)$/i;
const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

export interface QuestionZip {
  records: Record<string, unknown>[];
  /** Images by lowercase file name. */
  images: Map<string, File>;
  sheetName: string | null;
  /** Problems with the ZIP itself (no spreadsheet, two images with the same name, …). */
  problems: string[];
}

export const isZip = (file: File) => /\.zip$/i.test(file.name) || file.type === "application/zip" || file.type === "application/x-zip-compressed";

export async function readQuestionZip(file: Blob): Promise<QuestionZip> {
  const { unzipSync } = await import("fflate");
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()));

  const problems: string[] = [];
  const sheets: [string, Uint8Array][] = [];
  const images = new Map<string, File>();

  for (const [path, data] of Object.entries(entries)) {
    const parts = path.split("/");
    const base = parts[parts.length - 1];
    // Folders, macOS metadata, hidden files and Excel lock files (~$…).
    if (!base || parts[0] === "__MACOSX" || base.startsWith(".") || base.startsWith("~$")) continue;

    if (SHEET_FILE.test(base)) {
      sheets.push([path, data]);
    } else if (IMAGE_FILE.test(base)) {
      const key = imageKey(base);
      if (images.has(key)) {
        problems.push(`Ada dua gambar bernama ${base} di ZIP. Beri nama yang berbeda.`);
        continue;
      }
      const ext = base.split(".").pop()!.toLowerCase();
      images.set(key, new File([data as BlobPart], base, { type: MIME[ext] }));
    }
  }

  if (sheets.length !== 1) {
    problems.unshift(
      sheets.length
        ? `ZIP berisi ${sheets.length} file Excel/CSV (${sheets.map(([p]) => p).join(", ")}). Sisakan satu saja.`
        : "ZIP tidak berisi file Excel (.xlsx) atau CSV.",
    );
    return { records: [], images, sheetName: null, problems };
  }

  const [sheetPath, sheetData] = sheets[0];
  const records = await readSheet(sheetData);
  return { records, images, sheetName: sheetPath.split("/").pop()!, problems };
}
