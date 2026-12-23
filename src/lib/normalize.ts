import type { InputEntry } from "./types";

const ZERO_WIDTH_CHARACTERS = /[\u180E\u200B-\u200D\u2060\uFEFF]/gu;
const UNICODE_DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/gu;

export function normalizeIdentifier(value: string): string {
  return value
    .replace(ZERO_WIDTH_CHARACTERS, "")
    .replace(UNICODE_DASHES, "-")
    .trim()
    .replace(/\s+/gu, "")
    .toUpperCase();
}

function countLineBreaks(value: string): number {
  return value.match(/\r\n|\r|\n/gu)?.length ?? 0;
}

export function splitInput(value: string): InputEntry[] {
  const entries: InputEntry[] = [];
  const firstOccurrence = new Map<string, number>();
  const separators = /[\r\n,;\t]+/gu;
  let cursor = 0;
  let lineNumber = 1;

  const addEntry = (original: string, entryLineNumber: number): void => {
    const normalized = normalizeIdentifier(original);
    if (!normalized) return;

    const duplicateOfIndex = firstOccurrence.get(normalized) ?? null;
    const index = entries.length;
    if (duplicateOfIndex === null) firstOccurrence.set(normalized, index);

    entries.push({
      original,
      normalized,
      lineNumber: entryLineNumber,
      isDuplicate: duplicateOfIndex !== null,
      duplicateOfIndex,
    });
  };

  for (const match of value.matchAll(separators)) {
    const separatorIndex = match.index;
    const separator = match[0];
    addEntry(value.slice(cursor, separatorIndex), lineNumber);
    lineNumber += countLineBreaks(separator);
    cursor = separatorIndex + separator.length;
  }

  addEntry(value.slice(cursor), lineNumber);
  return entries;
}
