import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { zipSync } from "fflate";
import { IMPORT_COLUMNS, parseQuestionRows, TEMPLATE_EXAMPLES } from "./question-import";
import { readQuestionZip } from "./zip-upload";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function sheet(gambar: string): Uint8Array {
  const rows = TEMPLATE_EXAMPLES.map((r, i) => ({ ...r, gambar_url: i === 1 ? gambar : "" }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows, { header: [...IMPORT_COLUMNS] }), "Soal");
  return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));
}

const zipBlob = (files: Record<string, Uint8Array>) => new Blob([zipSync(files)]);

describe("readQuestionZip", () => {
  it("finds the spreadsheet and images in subfolders, ignoring macOS metadata", async () => {
    const z = await readQuestionZip(
      zipBlob({
        "bank/Soal Tryout.xlsx": sheet("Figur_01.png"),
        "bank/gambar/Figur_01.png": PNG,
        "__MACOSX/bank/gambar/._Figur_01.png": PNG,
        "bank/.DS_Store": PNG,
      }),
    );
    expect(z.problems).toEqual([]);
    expect(z.sheetName).toBe("Soal Tryout.xlsx");
    expect([...z.images.keys()]).toEqual(["figur_01.png"]);
    expect(z.images.get("figur_01.png")!.type).toBe("image/png");
    const parsed = parseQuestionRows(z.records, z.images);
    expect(parsed.errors).toEqual([]);
    expect(parsed.rows[1].image_url).toBe("Figur_01.png");
  });

  it("needs exactly one spreadsheet", async () => {
    expect((await readQuestionZip(zipBlob({ "a.png": PNG }))).problems[0]).toContain("tidak berisi file Excel");
    expect((await readQuestionZip(zipBlob({ "a.xlsx": sheet(""), "b.csv": new Uint8Array([97]) }))).problems[0]).toContain("2 file");
  });

  it("reports two images with the same name", async () => {
    const z = await readQuestionZip(zipBlob({ "s.xlsx": sheet(""), "x/a.png": PNG, "y/A.png": PNG }));
    expect(z.problems.join()).toContain("dua gambar bernama");
  });
});
