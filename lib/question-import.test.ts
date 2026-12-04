import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { IMPORT_COLUMNS, parseQuestionRows, TEMPLATE_EXAMPLES } from "./question-import";

describe("template round trip", () => {
  it("an .xlsx written from the template examples parses without errors", () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(TEMPLATE_EXAMPLES, { header: [...IMPORT_COLUMNS] }), "Soal");
    const read = XLSX.read(XLSX.write(wb, { type: "array", bookType: "xlsx" }), { type: "array" });
    const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(read.Sheets.Soal, { defval: "", raw: false, blankrows: true });
    const r = parseQuestionRows(records);
    expect(r.errors).toEqual([]);
    expect(r.rows).toHaveLength(3);
  });
});

const rows = () => TEMPLATE_EXAMPLES.map((r) => ({ ...r })) as Record<string, unknown>[];

describe("parseQuestionRows", () => {
  it("accepts the template examples", () => {
    const r = parseQuestionRows(rows());
    expect(r.errors).toEqual([]);
    expect(r.rows).toHaveLength(3);
    expect(r.rows[0]).toMatchObject({ row: 2, subtes: "TWK", correct: "D" });
    expect(r.rows[2].correct).toBeNull();
    expect(r.rows[2].options.map((o) => o.points)).toEqual([2, 5, 3, 4, 1]);
  });

  it("skips empty rows but keeps spreadsheet row numbers", () => {
    const input = rows();
    input.splice(1, 0, {});
    const r = parseQuestionRows(input);
    expect(r.rows.map((q) => q.row)).toEqual([2, 4, 5]);
  });

  it("reports a bad key, missing option and bad TKP points", () => {
    const input = rows();
    input[0].kunci = "F";
    input[1].opsi_c = "";
    input[2].poin_b = 4; // 4 used twice
    const r = parseQuestionRows(input);
    expect(r.rows).toHaveLength(0);
    expect(r.errors.map((e) => e.row)).toEqual([2, 3, 4]);
    expect(r.errors[0].message).toContain("kunci");
    expect(r.errors[1].message).toContain("opsi C");
    expect(r.errors[2].message).toContain("masing-masing sekali");
  });

  it("flags the same question twice in one file", () => {
    const input = [...rows(), { ...rows()[0] }];
    const r = parseQuestionRows(input);
    expect(r.errors).toEqual([{ row: 5, message: "soal sama dengan baris 2" }]);
  });

  it("lists missing required columns", () => {
    const r = parseQuestionRows([{ subtes: "TWK", soal: "x" }]);
    expect(r.missingColumns).toContain("kunci");
  });

  it("accepts lower-case subtes and headers with spaces", () => {
    const input = rows().map((r) => {
      const { subtes, ...rest } = r;
      return { ...rest, " Subtes ": String(subtes).toLowerCase() };
    });
    expect(parseQuestionRows(input).errors).toEqual([]);
  });
});

describe("gambar_url", () => {
  const withImage = (v: string) => {
    const input = rows();
    input[1].gambar_url = v;
    return input;
  };
  const zip = new Map([["tiu_figural_01.png", { size: 1000 }], ["besar.png", { size: 3 * 1024 * 1024 }]]);

  it("keeps https links working", () => {
    const r = parseQuestionRows(withImage("https://example.com/a.png"));
    expect(r.errors).toEqual([]);
    expect(r.rows[1].image_url).toBe("https://example.com/a.png");
  });

  it("accepts a file name that is in the ZIP (any case) and keeps the name for the upload step", () => {
    const r = parseQuestionRows(withImage("TIU_Figural_01.PNG"), zip);
    expect(r.errors).toEqual([]);
    expect(r.rows[1].image_url).toBe("TIU_Figural_01.PNG");
  });

  it("reports an image missing from the ZIP", () => {
    expect(parseQuestionRows(withImage("tiu_figural_02.png"), zip).errors).toEqual([
      { row: 3, message: "gambar tiu_figural_02.png tidak ada di ZIP" },
    ]);
  });

  it("reports an image over 2 MB", () => {
    expect(parseQuestionRows(withImage("besar.png"), zip).errors[0].message).toContain("lebih dari 2 MB");
  });

  it("asks for a ZIP when a plain spreadsheet names a file", () => {
    expect(parseQuestionRows(withImage("tiu_figural_01.png")).errors[0].message).toContain("unggah ZIP");
  });

  it("rejects paths and non-image values", () => {
    for (const v of ["gambar/tiu_figural_01.png", "abc", "http://example.com/a.png", "soal.gif"]) {
      expect(parseQuestionRows(withImage(v), zip).errors[0].message, v).toContain("gambar_url harus");
    }
  });
});

describe("duplicates with images", () => {
  const figural = (img: string) => ({ ...rows()[1], soal: "Gambar manakah yang tepat?", opsi_a: "Gambar A", opsi_b: "Gambar B", opsi_c: "Gambar C", opsi_d: "Gambar D", opsi_e: "Gambar E", gambar_url: img });
  const zip = new Map([["f1.png", { size: 10 }], ["f2.png", { size: 10 }]]);

  it("same text and options with different images are different questions", () => {
    expect(parseQuestionRows([figural("f1.png"), figural("f2.png")], zip).errors).toEqual([]);
  });

  it("same text, options and image is a duplicate", () => {
    expect(parseQuestionRows([figural("f1.png"), figural("f1.png")], zip).errors).toEqual([{ row: 3, message: "soal sama dengan baris 2" }]);
  });
});
