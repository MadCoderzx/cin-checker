import type { ParseResult } from "./types";

function protectSpreadsheetFormula(value: string): string {
  return /^[\s\u0000-\u001F]*[=+\-@]/u.test(value) ? `'${value}` : value;
}

function csvCell(value: string | number | null): string {
  const safeValue = protectSpreadsheetFormula(value === null ? "" : String(value));
  return `"${safeValue.replace(/"/gu, '""')}"`;
}

export function exportResultsCsv(results: readonly ParseResult[]): string {
  const headers = [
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
  const rows = results.map((result) => [
    result.identifier,
    result.kind,
    result.status,
    result.decoded.entityType,
    result.decoded.listingStatus,
    result.decoded.state,
    result.decoded.year,
    result.decoded.companyType,
    result.decoded.industryCode,
    result.decoded.registrationNumber,
    result.errors.map((error) => error.message).join("; "),
    result.warnings.map((warning) => warning.message).join("; "),
  ]);

  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
