import type { InputEntry } from "./types";

const ZERO_WIDTH_CHARACTERS = /[\u180E\u200B-\u200D\u2060\uFEFF]/gu;
const UNICODE_DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/gu;
const LIST_PREFIX = /^(?:\d+[.)]|[-*•])\s+/u;

function stripInputDecorations(value: string): string {
  let cleaned = value
    .replace(ZERO_WIDTH_CHARACTERS, "")
    .replace(UNICODE_DASHES, "-")
    .trim();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if (cleaned.length >= 2 && (first === '"' || first === "'") && last === first) {
      cleaned = cleaned.slice(1, -1).trim();
    }
    cleaned = cleaned.replace(LIST_PREFIX, "").trim();
  }

  return cleaned;
}

export function normalizeIdentifier(value: string): string {
  return stripInputDecorations(value)
    .replace(/\s+/gu, "")
    .toUpperCase();
}

export function isLlpinShaped(value: string): boolean {
  const identifier = normalizeIdentifier(value);
  const hyphenCount = Array.from(identifier).filter((character) => character === "-").length;
  if (hyphenCount > 2) return false;

  const compact = identifier.replace(/-/gu, "");
  const characters = Array.from(compact);
  const prefix = characters.slice(0, 3).join("");
  const suffix = characters.slice(3);
  const prefixLetters = prefix.match(/[A-Z]/gu)?.length ?? 0;
  const suffixDigits = suffix.filter((character) => /^\d$/u.test(character)).length;

  if (
    hyphenCount === 1 &&
    identifier.indexOf("-") === 3 &&
    prefixLetters >= 2 &&
    (suffix.length === 4 || suffix.length === 5)
  ) {
    return true;
  }

  if (
    hyphenCount === 0 &&
    characters.length === 7 &&
    prefixLetters >= 2 &&
    /^[0-9OI]{4}$/u.test(suffix.join(""))
  ) {
    return true;
  }

  if (
    hyphenCount === 1 &&
    (characters.length === 7 || characters.length === 8) &&
    prefixLetters >= 2 &&
    (suffix.length === 4 || suffix.length === 5) &&
    suffixDigits >= 3
  ) {
    return true;
  }

  return (
    hyphenCount === 2 &&
    (characters.length === 6 || characters.length === 7) &&
    prefixLetters === 3 &&
    (suffix.length === 3 || suffix.length === 4) &&
    /^\d{3,4}$/u.test(suffix.join(""))
  );
}

function isListMarker(value: string): boolean {
  return /^\d+[.)]$/u.test(value) || normalizeIdentifier(value) === "-";
}

function isLikelyIdentifierToken(value: string): boolean {
  const identifier = normalizeIdentifier(value);
  const length = Array.from(identifier).length;
  return (
    length === 21 ||
    /^F\d{5}$/.test(identifier) ||
    isLlpinShaped(identifier) ||
    (length >= 18 && /^[A-Z0-9-]+$/u.test(identifier))
  );
}

function splitLineTokens(value: string): string[] {
  const words = value.trim().split(/\s+/u).filter(Boolean);
  const fragments: string[] = [];

  for (let index = 0; index < words.length; index += 1) {
    const word = words[index]!;
    if (isListMarker(word) && index + 1 < words.length) {
      fragments.push(`${word} ${words[index + 1]}`);
      index += 1;
    } else {
      fragments.push(word);
    }
  }

  const tokens: string[] = [];
  let current = "";

  for (const fragment of fragments) {
    if (!current) {
      current = fragment;
    } else if (isLikelyIdentifierToken(current) || isLikelyIdentifierToken(fragment)) {
      tokens.push(current);
      current = fragment;
    } else {
      current += ` ${fragment}`;
    }
  }

  if (current) tokens.push(current);
  return tokens.length === 1 ? [value] : tokens;
}

function countLineBreaks(value: string): number {
  return value.match(/\r\n|\r|\n/gu)?.length ?? 0;
}

export function splitInput(value: string): InputEntry[] {
  const entries: InputEntry[] = [];
  const firstOccurrence = new Map<string, { index: number; lineNumber: number }>();
  const separators = /[\r\n,;\t]+/gu;
  let cursor = 0;
  let lineNumber = 1;

  const addEntry = (original: string, entryLineNumber: number): void => {
    const normalized = normalizeIdentifier(original);
    if (!normalized) return;

    const first = firstOccurrence.get(normalized) ?? null;
    const index = entries.length;
    if (first === null) firstOccurrence.set(normalized, { index, lineNumber: entryLineNumber });

    entries.push({
      original,
      normalized,
      lineNumber: entryLineNumber,
      isDuplicate: first !== null,
      duplicateOfIndex: first?.index ?? null,
      duplicateOfLineNumber: first?.lineNumber ?? null,
    });
  };

  for (const match of value.matchAll(separators)) {
    const separatorIndex = match.index;
    const separator = match[0];
    const segment = value.slice(cursor, separatorIndex);
    for (const token of splitLineTokens(segment)) addEntry(token, lineNumber);
    lineNumber += countLineBreaks(separator);
    cursor = separatorIndex + separator.length;
  }

  for (const token of splitLineTokens(value.slice(cursor))) addEntry(token, lineNumber);
  return entries;
}
