import { describe, expect, it } from "vitest";
import { compareRows } from "./compareRows";
import { buildComparisonRows, buildIssueRows, type ExportReviews } from "./exportComparison";

const sourceA = [
  { SKU: "001", Product: "Notebook", Price: "10", Stock: "4" },
  { SKU: "002", Product: "Pen", Price: "2", Stock: "8" },
  { SKU: "003", Product: "Folder", Price: "5", Stock: "3" },
];
const sourceB = [
  { SKU: "001", Product: "Notebook", Price: "12", Stock: "6" },
  { SKU: "002", Product: "Pen", Price: "2", Stock: "8" },
  { SKU: "004", Product: "Pencil", Price: "1", Stock: "9" },
];

function sampleResult() {
  return compareRows(sourceA, sourceB, "SKU");
}

describe("buildComparisonRows", () => {
  it("exports every classified record, including unchanged records", () => {
    const result = sampleResult();
    const rows = buildComparisonRows(result);
    expect(new Set(rows.map(row => row["Matching key"]))).toEqual(
      new Set(["001", "002", "003", "004"])
    );
    expect(rows.some(row => row.Status === "unchanged")).toBe(true);
    expect(rows.some(row => row.Status === "added")).toBe(true);
    expect(rows.some(row => row.Status === "removed")).toBe(true);
  });

  it("creates one export row per changed field", () => {
    const rows = buildComparisonRows(sampleResult());
    const changed = rows.filter(row => row["Matching key"] === "001");
    expect(changed).toHaveLength(2);
    expect(changed.map(row => row.Column)).toEqual(["Price", "Stock"]);
    expect(changed.map(row => [row["Source A value"], row["Source B value"]])).toEqual([
      ["10", "12"], ["4", "6"],
    ]);
  });

  it("exports Reviewed and its note on every changed-field row", () => {
    const result = sampleResult();
    const index = result.rows.findIndex(row => row.key === "001");
    const reviews: ExportReviews = { [index]: { status: "reviewed", note: "Checked against stock report" } };
    const rows = buildComparisonRows(result, reviews).filter(row => row["Matching key"] === "001");
    expect(rows).toHaveLength(2);
    expect(rows.every(row => row["Review status"] === "Reviewed")).toBe(true);
    expect(rows.every(row => row["Review notes"] === "Checked against stock report")).toBe(true);
  });

  it("exports Needs follow-up and preserves punctuation and line breaks in notes", () => {
    const result = sampleResult();
    const index = result.rows.findIndex(row => row.key === "003");
    const note = 'Check invoice, "urgent"\nContact supplier';
    const rows = buildComparisonRows(result, { [index]: { status: "follow_up", note } });
    const row = rows.find(item => item["Matching key"] === "003");
    expect(row?.["Review status"]).toBe("Needs follow-up");
    expect(row?.["Review notes"]).toBe(note);
  });

  it("defaults reviewable records without an entry to Needs review", () => {
    const rows = buildComparisonRows(sampleResult());
    expect(rows.filter(row => row.Status !== "unchanged").every(row =>
      row["Review status"] === "Needs review" && row["Review notes"] === ""
    )).toBe(true);
  });

  it("marks unchanged records Not needed, even if a review entry exists", () => {
    const result = sampleResult();
    const index = result.rows.findIndex(row => row.key === "002");
    const rows = buildComparisonRows(result, {
      [index]: { status: "reviewed", note: "Should not appear" },
    });
    const row = rows.find(item => item["Matching key"] === "002");
    expect(row?.["Review status"]).toBe("Not needed");
    expect(row?.["Review notes"]).toBe("");
  });

  it("preserves source records as JSON strings", () => {
    const row = buildComparisonRows(sampleResult()).find(item => item["Matching key"] === "001");
    expect(JSON.parse(row!["Source A record"])).toEqual(sourceA[0]);
    expect(JSON.parse(row!["Source B record"])).toEqual(sourceB[0]);
  });

  it("supports differently named matching keys and mapped fields", () => {
    const result = compareRows(
      [{ SKU: "A1", Price: "10" }],
      [{ "Product SKU": "A1", Cost: "15" }],
      "SKU",
      { sourceBMatchingColumn: "Product SKU", columnMappings: [{ sourceA: "Price", sourceB: "Cost" }] }
    );
    expect(buildComparisonRows(result)[0]).toMatchObject({
      "Matching key": "A1", "Status": "changed", "Source A value": "10", "Source B value": "15",
    });
  });
});

describe("buildIssueRows", () => {
  it("exports duplicate-key issues with source and original data row numbers", () => {
    const result = compareRows(
      [{ SKU: "001", Product: "A" }, { SKU: "001", Product: "B" }],
      [{ SKU: "001", Product: "A" }],
      "SKU"
    );
    expect(buildIssueRows(result)).toEqual([
      { Issue: "Duplicate matching key", Source: "Source A", "Matching key": "001", "Data row": "1", "Field: SKU": "001", "Field: Product": "A" },
      { Issue: "Duplicate matching key", Source: "Source A", "Matching key": "001", "Data row": "2", "Field: SKU": "001", "Field: Product": "B" },
    ]);
  });

  it("exports missing-key issues and their source fields", () => {
    const result = compareRows(
      [{ SKU: "", Product: "Notebook" }, { SKU: "002", Product: "Pen" }],
      [{ SKU: "002", Product: "Pen" }],
      "SKU"
    );
    expect(buildIssueRows(result)[0]).toMatchObject({
      Issue: "Missing matching key", Source: "Source A", "Data row": "1", "Field: Product": "Notebook",
    });
  });

  it("returns an empty array when there are no matching-key issues", () => {
    expect(buildIssueRows(sampleResult())).toEqual([]);
  });
});
