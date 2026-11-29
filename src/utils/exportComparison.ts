import type { ComparisonResult } from "./compareRows";

type ExportRow = Record<string, string>;
export type ExportReviewEntry = {
  status: "open" | "reviewed" | "follow_up";
  note: string;
};
export type ExportReviews = Record<number, ExportReviewEntry>;

type ExportContext = {
  sourceAName: string;
  sourceBName: string;
  sourceAKey: string;
  sourceBKey: string;
};

const statuses = ["added", "removed", "changed", "unchanged"] as const;
const clean = (value: unknown): string => value == null ? "" : String(value);

// Prevent spreadsheet applications from interpreting imported text as formulas.
function safeSpreadsheetText(value: unknown): string {
  const raw = clean(value);
  return /^\s*[=+\-@]/.test(raw) ? "'" + raw : raw;
}

function csvCell(value: unknown): string {
  return '"' + safeSpreadsheetText(value).replace(/"/g, '""') + '"';
}

function toCsv(headers: string[], rows: ExportRow[]): string {
  return "\uFEFF" + [
    headers.map(csvCell).join(","),
    ...rows.map(row => headers.map(header => csvCell(row[header])).join(",")),
  ].join("\r\n");
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const comparisonHeaders = [
  "Matching key", "Status", "Column", "Source A value", "Source B value",
  "Source A record", "Source B record", "Review status", "Review notes",
];

function reviewStatus(status: ExportReviewEntry["status"] | undefined): string {
  switch (status) {
    case "reviewed": return "Reviewed";
    case "follow_up": return "Needs follow-up";
    default: return "Needs review";
  }
}

export function buildComparisonRows(
  result: ComparisonResult,
  reviews: ExportReviews = {}
): ExportRow[] {
  return result.rows.flatMap((row, index) => {
    const changes = row.status === "changed" ? row.differences : [null];
    return changes.map(change => ({
      "Matching key": row.key,
      "Status": row.status,
      "Column": change?.column ?? "",
      "Source A value": change?.oldValue ?? "",
      "Source B value": change?.newValue ?? "",
      "Source A record": JSON.stringify(row.oldRow ?? {}),
      "Source B record": JSON.stringify(row.newRow ?? {}),
      "Review status": row.status === "unchanged" ? "Not needed" : reviewStatus(reviews[index]?.status),
      "Review notes": row.status === "unchanged" ? "" : clean(reviews[index]?.note),
    }));
  });
}

function issueFieldHeaders(result: ComparisonResult): string[] {
  const names = new Set<string>();
  for (const issue of result.issues) {
    for (const record of issue.rows) {
      for (const name of Object.keys(record)) names.add(name);
    }
  }
  return [...names].map(name => `Field: ${name}`);
}

const issueBaseHeaders = ["Issue", "Source", "Matching key", "Data row"];

export function buildIssueRows(result: ComparisonResult): ExportRow[] {
  return result.issues.flatMap(issue => issue.rows.map((record, index) => {
    const values: ExportRow = {
      "Issue": issue.type === "duplicate_key" ? "Duplicate matching key" : "Missing matching key",
      "Source": `Source ${issue.source}`,
      "Matching key": issue.key,
      "Data row": clean(issue.rowNumbers[index]),
    };
    for (const [name, value] of Object.entries(record)) {
      values[`Field: ${name}`] = clean(value);
    }
    return values;
  }));
}

export function exportComparisonCsv(result: ComparisonResult, reviews: ExportReviews = {}): void {
  downloadBlob(
    new Blob([toCsv(comparisonHeaders, buildComparisonRows(result, reviews))], { type: "text/csv;charset=utf-8" }),
    "rowmora-comparison.csv"
  );
}

export function exportIssuesCsv(result: ComparisonResult): void {
  downloadBlob(
    new Blob([toCsv([...issueBaseHeaders, ...issueFieldHeaders(result)], buildIssueRows(result))], {
      type: "text/csv;charset=utf-8",
    }),
    "rowmora-needs-review.csv"
  );
}

export async function exportComparisonExcel(
  result: ComparisonResult,
  context: ExportContext,
  reviews: ExportReviews = {}
): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Rowmora";
  workbook.created = new Date();

  const reviewableIndices = result.rows.flatMap((row, index) => row.status === "unchanged" ? [] : [index]);
  const reviewedCount = reviewableIndices.filter(index => reviews[index]?.status === "reviewed").length;
  const followUpCount = reviewableIndices.filter(index => reviews[index]?.status === "follow_up").length;

  const summary = workbook.addWorksheet("Summary");
  const summaryRows: string[][] = [
    ["Rowmora comparison summary", ""],
    ["Source A", context.sourceAName],
    ["Source B", context.sourceBName],
    ["Source A matching key", context.sourceAKey],
    ["Source B matching key", context.sourceBKey],
    ["Mapped field pairs", String(result.mappings.length)],
    ...statuses.map(status => [status[0].toUpperCase() + status.slice(1), String(result.summary[status])]),
    ["Records classified", String(result.rows.length)],
    ["Reviewable records", String(reviewableIndices.length)],
    ["Reviewed", String(reviewedCount)],
    ["Needs follow-up", String(followUpCount)],
    ["Needs review", String(reviewableIndices.length - reviewedCount - followUpCount)],
    ["Records with matching-key issues", String(buildIssueRows(result).length)],
    ["Note", "Records with missing or duplicate matching keys are excluded from automatic matching."],
    ["Source A unmapped columns", result.sourceAOnlyColumns.join(", ")],
    ["Source B unmapped columns", result.sourceBOnlyColumns.join(", ")],
  ];
  summaryRows.forEach(values => summary.addRow(values.map(safeSpreadsheetText)));
  summary.getColumn(1).width = 34;
  summary.getColumn(2).width = 80;
  summary.getRow(1).font = { bold: true, size: 15, color: { argb: "FF214B38" } };
  summary.getColumn(2).alignment = { vertical: "top", wrapText: true };
  summary.getRow(17).height = 32;
  summary.eachRow(row => row.eachCell(cell => { cell.numFmt = "@"; }));

  function addTable(name: string, headers: string[], rows: ExportRow[]) {
    const sheet = workbook.addWorksheet(name);
    sheet.addRow(headers);
    for (const row of rows) {
      sheet.addRow(headers.map(header => safeSpreadsheetText(row[header])));
    }
    const header = sheet.getRow(1);
    header.height = 29;
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF486C57" } };
    header.alignment = { vertical: "middle", wrapText: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: Math.max(1, rows.length + 1), column: headers.length },
    };
    sheet.columns.forEach((column, index) => {
      const label = headers[index];
      column.width = label === "Issue" ? 27 : label === "Data row" ? 13
        : label === "Source" ? 16 : label === "Status" ? 15
        : label === "Review status" ? 21 : label === "Review notes" ? 44
        : label === "Matching key" ? 21 : label?.startsWith("Field:") ? 26
        : label?.includes("record") ? 54 : 25;
    });
    for (let i = 2; i <= rows.length + 1; i++) {
      const row = sheet.getRow(i);
      row.alignment = { vertical: "top" };
      if (i % 2 === 0) {
        row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F7F4" } };
      }
      row.eachCell(cell => { cell.numFmt = "@"; });
    }
    return sheet;
  }

  addTable("Comparison Details", comparisonHeaders, buildComparisonRows(result, reviews));
  addTable("Needs Review", [...issueBaseHeaders, ...issueFieldHeaders(result)], buildIssueRows(result));
  const buffer = await workbook.xlsx.writeBuffer();
  downloadBlob(new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  }), "rowmora-comparison.xlsx");
}
