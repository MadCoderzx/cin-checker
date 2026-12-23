import { useEffect, useState } from "react";
import type { CheckedEntry } from "./types";
import { ResultRow } from "./ResultRow";

const PAGE_SIZE = 50;

interface ResultsListProps {
  entries: CheckedEntry[];
}

export function ResultsList({ entries }: ResultsListProps) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const firstIndex = (page - 1) * PAGE_SIZE;
  const visibleEntries = entries.slice(firstIndex, firstIndex + PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [entries]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return (
    <section className="results-list" aria-label="Checked identifiers">
      <div className="results-count">
        <span>
          Showing <strong>{entries.length === 0 ? 0 : firstIndex + 1}–{Math.min(firstIndex + PAGE_SIZE, entries.length)}</strong> of{" "}
          <strong>{entries.length.toLocaleString()}</strong>
        </span>
        {entries.length > PAGE_SIZE && (
          <span className="page-size-note">50 records per page</span>
        )}
      </div>
      <div className="desktop-results">
        <div className="table-scroll">
          <table className="results-table">
            <thead>
              <tr>
                <th scope="col">Identifier</th>
                <th scope="col">Status</th>
                <th scope="col">Entity</th>
                <th scope="col">Listing</th>
                <th scope="col">State / UT</th>
                <th scope="col">Year</th>
                <th scope="col">Type</th>
                <th scope="col">Review notes</th>
                <th scope="col">
                  <span className="visually-hidden">Breakdown</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleEntries.map((entry, index) => (
                <ResultRow
                  entry={entry}
                  layout="table"
                  key={`${entry.result.identifier}-${entry.input.lineNumber}-${firstIndex + index}`}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mobile-results">
        {visibleEntries.map((entry, index) => (
          <ResultRow
            entry={entry}
            layout="card"
            key={`${entry.result.identifier}-${entry.input.lineNumber}-${firstIndex + index}`}
          />
        ))}
      </div>
      {entries.length === 0 && <p className="no-filter-results">No entries match this filter.</p>}
      {pageCount > 1 && (
        <nav className="pagination" aria-label="Result pages">
          <button
            className="page-button"
            type="button"
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            ← <span>Previous</span>
          </button>
          <span className="page-indicator">
            Page <strong>{page}</strong> of <strong>{pageCount}</strong>
          </span>
          <button
            className="page-button"
            type="button"
            aria-label="Next page"
            disabled={page === pageCount}
            onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
          >
            <span>Next</span> →
          </button>
        </nav>
      )}
    </section>
  );
}
