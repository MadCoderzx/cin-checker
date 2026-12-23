import { useState } from "react";
import type { ParseResult, ValidationIssue, ValidationWarning } from "../lib/types";
import type { CheckedEntry } from "./types";
import { SegmentBreakdown } from "./SegmentBreakdown";

interface ResultRowProps {
  entry: CheckedEntry;
  layout: "table" | "card";
}

function typeCode(result: ParseResult): string {
  if (result.kind === "CIN" && Array.from(result.identifier).length === 21) {
    return Array.from(result.identifier).slice(12, 15).join("");
  }
  if (result.kind === "LLPIN") return "LLP";
  if (result.kind === "FCRN") return "FCRN";
  return "—";
}

function typeLabel(result: ParseResult): string {
  const code = typeCode(result);
  if (result.kind === "CIN" && result.decoded.companyType) {
    return `${code} · ${result.decoded.companyType}`;
  }
  if (result.kind === "LLPIN") return "LLP";
  if (result.kind === "FCRN") return "Foreign company registration";
  return "—";
}

function mobileSummary(result: ParseResult): string {
  if (result.kind === "CIN") {
    const details = [
      result.decoded.listingStatus,
      result.decoded.companyType,
      result.decoded.state,
      result.decoded.year?.toString(),
    ].filter((value): value is string => Boolean(value));
    return details.join(" · ") || "Company identifier";
  }
  if (result.kind === "LLPIN") {
    return result.decoded.registrationNumber
      ? `LLP · Registration ${result.decoded.registrationNumber}`
      : "LLP";
  }
  if (result.kind === "FCRN") return "Foreign company registration";
  return "Unrecognised identifier";
}

function statusText(result: ParseResult): string {
  if (!result.valid) return "Invalid";
  return result.warnings.length > 0 ? "Valid with warning" : "Valid";
}

function StatusMark({ result }: { result: ParseResult }) {
  const symbol = !result.valid ? "×" : result.warnings.length > 0 ? "!" : "✓";
  const tone = !result.valid ? "invalid" : result.warnings.length > 0 ? "warning" : "valid";
  return (
    <span className={`status-mark status-mark--${tone}`}>
      <span className="status-symbol" aria-hidden="true">
        {symbol}
      </span>
      <span>{statusText(result)}</span>
    </span>
  );
}

function IssueMessages({
  errors,
  warnings,
}: {
  errors: ValidationIssue[];
  warnings: ValidationWarning[];
}) {
  if (errors.length === 0 && warnings.length === 0) return null;
  return (
    <ul className="issue-list">
      {errors.map((error, index) => (
        <li className="issue-item issue-item--error" key={`${error.code}-${index}`}>
          <span className="issue-bullet" aria-hidden="true">
            ×
          </span>
          {error.message}
        </li>
      ))}
      {warnings.map((warning) => (
        <li className="issue-item issue-item--warning" key={warning.code}>
          <span className="issue-bullet" aria-hidden="true">
            !
          </span>
          {warning.message}
        </li>
      ))}
    </ul>
  );
}

function ExpandControl({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  return (
    <button className="expand-control" type="button" aria-expanded={expanded} onClick={onToggle}>
      <span>{expanded ? "Hide breakdown" : "View breakdown"}</span>
      <span className={`expand-chevron${expanded ? " is-expanded" : ""}`} aria-hidden="true">
        ↓
      </span>
    </button>
  );
}

export function ResultRow({ entry, layout }: ResultRowProps) {
  const [expanded, setExpanded] = useState(false);
  const { input, result } = entry;
  const duplicateLabel = input.isDuplicate
    ? `Duplicate of line ${input.duplicateOfLineNumber}`
    : "";
  const entity =
    result.kind === "CIN"
      ? "Company"
      : result.kind === "LLPIN"
        ? "Limited liability partnership"
        : result.kind === "FCRN"
          ? "Foreign company"
          : "Unrecognized";
  const cells = [
    ["Entity", entity],
    ["Listing", result.decoded.listingStatus ?? "—"],
    ["State / UT", result.decoded.state ?? "—"],
    ["Year", result.decoded.year?.toString() ?? "—"],
    ["Type", typeLabel(result)],
  ];

  if (layout === "card") {
    return (
      <article className={`result-card result-card--${result.status}`}>
        <div className="result-card-heading">
          <div className="result-identifier-wrap">
            <code className="result-identifier" title={result.identifier}>
              {result.identifier}
            </code>
            <span className="result-line">
              Line {input.lineNumber}
              {input.isDuplicate && <span className="duplicate-tag">{duplicateLabel}</span>}
            </span>
          </div>
          <StatusMark result={result} />
        </div>
        <p className="result-summary">{mobileSummary(result)}</p>
        <dl className="result-fields result-fields--mobile">
          {cells.map(([label, value]) => (
            <div className="result-field" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <IssueMessages errors={result.errors} warnings={result.warnings} />
        <div className="result-card-footer">
          <ExpandControl expanded={expanded} onToggle={() => setExpanded(!expanded)} />
        </div>
        {expanded && <SegmentBreakdown result={result} />}
      </article>
    );
  }

  return (
    <>
      <tr className={`result-row result-row--${result.status}`}>
        <td className="identifier-cell">
          <code className="result-identifier" title={result.identifier}>
            {result.identifier}
          </code>
          <span className="result-line">
            Line {input.lineNumber}
            {input.isDuplicate && <span className="duplicate-tag">{duplicateLabel}</span>}
          </span>
        </td>
        <td>
          <StatusMark result={result} />
        </td>
        <td>{entity}</td>
        <td>{result.decoded.listingStatus ?? "—"}</td>
        <td>{result.decoded.state ?? "—"}</td>
        <td>{result.decoded.year?.toString() ?? "—"}</td>
        <td className="type-cell">{typeLabel(result)}</td>
        <td className="review-cell">
          <IssueMessages errors={result.errors} warnings={result.warnings} />
          {result.errors.length === 0 && result.warnings.length === 0 && (
            <span className="quiet-dash">—</span>
          )}
        </td>
        <td className="breakdown-cell">
          <ExpandControl expanded={expanded} onToggle={() => setExpanded(!expanded)} />
        </td>
      </tr>
      {expanded && (
        <tr className="breakdown-row">
          <td colSpan={9}>
            <SegmentBreakdown result={result} />
          </td>
        </tr>
      )}
    </>
  );
}
