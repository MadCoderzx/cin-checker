import type { SummaryFilter } from "./types";

export interface SummaryCounts {
  all: number;
  valid: number;
  warnings: number;
  invalid: number;
  duplicates: number;
}

interface SummaryBarProps {
  counts: SummaryCounts;
  selected: SummaryFilter;
  onSelect: (filter: SummaryFilter) => void;
}

const FILTERS: Array<{ id: SummaryFilter; label: string }> = [
  { id: "all", label: "All entries" },
  { id: "valid", label: "Valid" },
  { id: "warnings", label: "With warnings" },
  { id: "invalid", label: "Invalid" },
  { id: "duplicates", label: "Duplicates" },
];

export function SummaryBar({ counts, selected, onSelect }: SummaryBarProps) {
  return (
    <nav className="summary-bar" aria-label="Filter results">
      <div className="summary-intro">
        <span className="section-kicker">
          <span className="kicker-index">02</span>
          <span>Review the register</span>
        </span>
        <span className="summary-total">{counts.all.toLocaleString()} entries checked</span>
      </div>
      <div className="summary-filters">
        {FILTERS.map(({ id, label }) => (
          <button
            className={`filter-pill${selected === id ? " is-selected" : ""}`}
            type="button"
            key={id}
            aria-pressed={selected === id}
            onClick={() => onSelect(id)}
          >
            <span>{label}</span>
            {" "}
            <span className="filter-count">
              {counts[id].toLocaleString()}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}
