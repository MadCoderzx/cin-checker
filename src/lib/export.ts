import type { ParseResult } from "./types";

export interface CsvExportEntry {
  lineNumber: number;
  result: ParseResult;
}

function protectSpreadsheetFormula(value: string): string {
  return /^[\s\u0000-\u001F]*[=+\-@]/u.test(value) ? `'${value}` : value;
}

function csvCell(value: string | number | null): string {
  const safeValue = protectSpreadsheetFormula(value === null ? "" : String(value));
  return `"${safeValue.replace(/"/gu, '""')}"`;
}

export function exportResultsCsv(entries: readonly CsvExportEntry[]): string {
  const headers = [
    "Line",
    "Identifier",
    "Kind",
    "Status",
    "Entity",
    "Listing",
    "State",
    "Year",
    "Company type",
    "Industry code",
    "Registration number",
    "Errors",
    "Warnings",
  ];
  const rows = entries.map(({ lineNumber, result }) => [
    lineNumber,
    result.identifier,
    result.kind,
    result.status,
    result.kind === "LLPIN"
      ? "LLP"
      : result.kind === "CIN" || result.kind === "FCRN"
        ? "Company"
        : "",
    result.decoded.listingStatus,
    result.decoded.state,
    result.decoded.year,
    result.decoded.companyType,
    result.decoded.industryCode,
    result.decoded.registrationNumber,
    result.errors.map((error) => error.message).join("; "),
    result.warnings.map((warning) => warning.message).join("; "),
  ]);

  return `\uFEFF${[headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
}
