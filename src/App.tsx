import { useEffect, useMemo, useRef, useState } from "react";
import { parseIdentifier } from "./lib/classify";
import { exportResultsCsv } from "./lib/export";
import { splitInput } from "./lib/normalize";
import { EmptyState } from "./components/EmptyState";
import { InputPanel } from "./components/InputPanel";
import { ResultsList } from "./components/ResultsList";
import { SummaryBar, type SummaryCounts } from "./components/SummaryBar";
import type { CheckedEntry, SummaryFilter } from "./components/types";

const MAX_ENTRIES = 10_000;

const EXAMPLE_INPUT = [
  "L17110MH1973PLC019786",
  "AAA-0001",
  "L17110MH1973PTC000000",
  "L17110XX1973PLC019786",
].join("\n");

type InputFeedback = {
  message: string;
  tone: "prompt" | "limit" | "success";
};

function isIncludedByFilter(entry: CheckedEntry, filter: SummaryFilter): boolean {
  switch (filter) {
    case "valid":
      return entry.result.valid;
    case "warnings":
      return entry.result.warnings.length > 0;
    case "invalid":
      return !entry.result.valid;
    case "duplicates":
      return entry.input.isDuplicate;
    case "all":
      return true;
  }
}

function getSummaryCounts(entries: CheckedEntry[]): SummaryCounts {
  return entries.reduce<SummaryCounts>(
    (counts, entry) => {
      counts.all += 1;
      if (entry.result.valid) counts.valid += 1;
      else counts.invalid += 1;
      if (entry.result.warnings.length > 0) counts.warnings += 1;
      if (entry.input.isDuplicate) counts.duplicates += 1;
      return counts;
    },
    { all: 0, valid: 0, warnings: 0, invalid: 0, duplicates: 0 },
  );
}

function getPlainTextResults(entries: CheckedEntry[]): string {
  return entries
    .map(({ input, result }) => {
      const status = !result.valid
        ? "Invalid"
        : result.warnings.length > 0
          ? "Valid with warning"
          : "Valid";
      const details = [...result.errors, ...result.warnings].map((issue) => issue.message);
      return [
        `Line ${input.lineNumber}: ${result.identifier} — ${status}`,
        ...details.map((detail) => `  ${detail}`),
      ].join("\n");
    })
    .join("\n\n");
}

function App() {
  const [input, setInput] = useState("");
  const [checkedInput, setCheckedInput] = useState<string | null>(null);
  const [entries, setEntries] = useState<CheckedEntry[] | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<SummaryFilter>("all");
  const [feedback, setFeedback] = useState<InputFeedback | null>(null);
  const [actionFeedback, setActionFeedback] = useState("");
  const resultsRef = useRef<HTMLElement | null>(null);
  const scrollToResultsRef = useRef(false);
  const isStale = entries !== null && checkedInput !== input;

  const checkedEntries = useMemo(() => entries ?? [], [entries]);
  const counts = useMemo(() => getSummaryCounts(checkedEntries), [checkedEntries]);
  const filteredEntries = useMemo(
    () => checkedEntries.filter((entry) => isIncludedByFilter(entry, filter)),
    [checkedEntries, filter],
  );

  useEffect(() => {
    if (!scrollToResultsRef.current) return;
    scrollToResultsRef.current = false;
    const results = resultsRef.current;
    if (!results || typeof results.scrollIntoView !== "function") return;

    const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    results.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [entries]);

  function runCheck(source: string): void {
    const parsedEntries = splitInput(source);
    if (parsedEntries.length === 0) {
      setFeedback({ tone: "prompt", message: "Paste at least one CIN or LLPIN to begin." });
      return;
    }
    if (parsedEntries.length > MAX_ENTRIES) {
      setFeedback({
        tone: "limit",
        message: `This check contains ${parsedEntries.length.toLocaleString()} entries. The limit is 10,000; split the list and try again.`,
      });
      return;
    }

    const currentYear = new Date().getFullYear();
    const checked: CheckedEntry[] = parsedEntries.map((entry) => ({
      input: entry,
      result: parseIdentifier(entry.normalized, currentYear, entry.extractedFromSurroundingText),
    }));
    scrollToResultsRef.current = true;
    setEntries(checked);
    setCheckedInput(source);
    setFilter("all");
    setPage(1);
    setFeedback({
      tone: "success",
      message: `${checked.length.toLocaleString()} ${checked.length === 1 ? "entry" : "entries"} checked.`,
    });
    setActionFeedback("");
  }

  function handleInputChange(value: string): void {
    setInput(value);
    setFeedback(null);
    setActionFeedback("");
  }

  function clearAll(): void {
    scrollToResultsRef.current = false;
    setInput("");
    setCheckedInput(null);
    setEntries(null);
    setPage(1);
    setFilter("all");
    setFeedback(null);
    setActionFeedback("");
  }

  function loadExample(): void {
    setInput(EXAMPLE_INPUT);
    setFeedback(null);
    setActionFeedback("");
    runCheck(EXAMPLE_INPUT);
  }

  function selectFilter(selected: SummaryFilter): void {
    setFilter(selected);
    setPage(1);
  }

  async function copyResults(): Promise<void> {
    if (!navigator.clipboard?.writeText) {
      setActionFeedback(
        "Copy is unavailable in this browser. Select and copy the results manually.",
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(getPlainTextResults(checkedEntries));
      setActionFeedback(`${checkedEntries.length.toLocaleString()} results copied.`);
    } catch {
      setActionFeedback(
        "The clipboard could not be accessed. Check browser permissions and try again.",
      );
    }
  }

  function downloadCsv(): void {
    const exportEntries = checkedEntries.map(({ input: source, result }) => ({
      lineNumber: source.lineNumber,
      result,
    }));
    const blob = new Blob([exportResultsCsv(exportEntries)], { type: "text/csv;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `filesure-cin-check-${new Date().toISOString().slice(0, 10)}.csv`;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
    setActionFeedback("CSV export prepared for download.");
  }

  const recognizedKinds = useMemo(() => {
    if (entries === null) return null;
    const kindCounts = { CIN: 0, LLPIN: 0, FCRN: 0, unknown: 0 };
    for (const entry of entries) {
      kindCounts[entry.result.kind] += 1;
    }
    return kindCounts;
  }, [entries]);

  return (
    <div className="site-frame">
      <header className="site-header">
        <a className="brand-lockup" href="#top">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" focusable="false">
              <rect x="1" y="1" width="13" height="13" rx="2" fill="#6D28D9" />
              <rect x="18" y="1" width="13" height="13" rx="2" fill="#8B5CF6" />
              <rect x="1" y="18" width="13" height="13" rx="2" fill="#8B5CF6" />
              <rect x="18" y="18" width="13" height="13" rx="2" fill="#6D28D9" />
            </svg>
          </span>
          <span className="brand-name">FILESURE</span>
        </a>
        <div className="header-meta">
          <span className="header-product">Free Tools · CIN / LLPIN Checker</span>
        </div>
      </header>

      <main id="top" className="page-content">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span /> IDENTIFIER READER
            </p>
            <h1>
              Know what the
              <br className="desktop-break" /> number says.
            </h1>
            <p className="hero-deck">
              A careful format check for company and LLP identifiers. Every segment, read in place.
            </p>
          </div>
          <div className="hero-aside">
            <span className="aside-rule" aria-hidden="true" />
            <p>
              A valid format is not proof of registration. No MCA lookup, upload, or network request
              is made.
            </p>
          </div>
        </section>

        <InputPanel
          value={input}
          feedback={feedback}
          onChange={handleInputChange}
          onCheck={() => runCheck(input)}
          onClear={clearAll}
          onExample={loadExample}
        />

        {entries === null ? (
          <EmptyState />
        ) : (
          <section className="results-section" aria-labelledby="results-heading" ref={resultsRef}>
            <div className="results-title-row">
              <div>
                <p className="section-kicker">
                  <span className="kicker-index">02</span>
                  <span>Review the register</span>
                </p>
                <h2 id="results-heading">Your results</h2>
              </div>
              <div className="result-actions">
                <button className="button button-secondary" type="button" onClick={copyResults}>
                  <span aria-hidden="true">▣</span> Copy results
                </button>
                <button className="button button-primary" type="button" onClick={downloadCsv}>
                  Export CSV <span aria-hidden="true">↓</span>
                </button>
              </div>
            </div>

            <div className={`results-notice${isStale ? " results-notice--stale" : ""}`}>
              <span className="notice-icon" aria-hidden="true">
                {isStale ? "↻" : "✓"}
              </span>
              <p>
                {isStale
                  ? "Input edited since this check. Results below are out of date."
                  : "Format validation only — nothing is uploaded."}
              </p>
              {recognizedKinds && (
                <span className="kind-counts">
                  {recognizedKinds.CIN.toLocaleString()} CIN ·{" "}
                  {recognizedKinds.LLPIN.toLocaleString()} LLPIN
                </span>
              )}
            </div>

            <SummaryBar counts={counts} selected={filter} onSelect={selectFilter} />
            <ResultsList
              key={filter}
              entries={filteredEntries}
              page={page}
              onPageChange={setPage}
            />
            {actionFeedback && (
              <p className="action-feedback" role="status" aria-live="polite">
                {actionFeedback}
              </p>
            )}
          </section>
        )}
      </main>

      <footer className="site-footer">
        <span>
          FILESURE <i>·</i> IDENTIFIER READER
        </span>
        <span>Built for careful work, one identifier at a time.</span>
      </footer>
    </div>
  );
}

export default App;
