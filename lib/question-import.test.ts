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
