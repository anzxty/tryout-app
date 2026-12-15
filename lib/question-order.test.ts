import { describe, expect, it } from "vitest";
import { orderQuestions } from "./question-order";

const qs = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
const ids = (list: { id: string }[]) => list.map((q) => q.id).join("");

describe("orderQuestions", () => {
  it("follows the attempt's order", () => {
    expect(ids(orderQuestions(qs, ["c", "a", "d", "b"]))).toBe("cadb");
  });
  it("keeps the tryout's order when the attempt has none", () => {
    expect(ids(orderQuestions(qs, null))).toBe("abcd");
    expect(ids(orderQuestions(qs, []))).toBe("abcd");
  });
  it("skips unknown and repeated ids and appends questions the order lacks", () => {
    expect(ids(orderQuestions(qs, ["d", "x", "d", "b"]))).toBe("dbac");
  });
});
