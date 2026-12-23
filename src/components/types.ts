import type { InputEntry, ParseResult } from "../lib/types";

export interface CheckedEntry {
  input: InputEntry;
  result: ParseResult;
}

export type SummaryFilter = "all" | "valid" | "warnings" | "invalid" | "duplicates";
