import type { InputEntry } from "./types";

const ZERO_WIDTH_CHARACTERS = /[\u180E\u200B-\u200D\u2060\uFEFF]/gu;
const UNICODE_DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/gu;
const LIST_PREFIX = /^(?:\d+[.)]\s*|[-*•]\s+)/u;

function stripInputDecorations(value: string): string {
  let cleaned = value.replace(ZERO_WIDTH_CHARACTERS, "").replace(UNICODE_DASHES, "-").trim();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if (cleaned.length >= 2 && (first === '"' || first === "'") && last === first) {
      cleaned = cleaned.slice(1, -1).trim();
    } else if (
      cleaned.length >= 2 &&
      ((first === "(" && last === ")") || (first === "[" && last === "]"))
    ) {
      cleaned = cleaned.slice(1, -1).trim();
    }
    cleaned = cleaned.replace(/\.+$/u, "").trim();
    cleaned = cleaned.replace(LIST_PREFIX, "").trim();
  }

  return cleaned;
}

export function normalizeIdentifier(value: string): string {
  return stripInputDecorations(value).replace(/\s+/gu, "").toUpperCase();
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
    (length === 21 && /\d/u.test(identifier)) ||
    /^F\d{5}$/.test(identifier) ||
    isLlpinShaped(identifier) ||
    /^[A-Z]{2,4}-\d{2,5}$/u.test(identifier) ||
    (length >= 18 && /^[LU]\d{5}[A-Z0-9-]*$/u.test(identifier))
  );
}

function isCompleteIdentifierToken(value: string): boolean {
  const identifier = normalizeIdentifier(value);
  return (
    /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/u.test(identifier) ||
    /^[A-Z]{3}-\d{4}$/u.test(identifier) ||
    /^F\d{5}$/u.test(identifier)
  );
}

function isBrokenIdentifierAttempt(value: string): boolean {
  const identifier = normalizeIdentifier(value);
  if (!identifier || identifier === "-" || isListMarker(value)) return false;
  if (/^[LU]\d/u.test(identifier)) return true;

  return value
    .trim()
    .split(/\s+/u)
    .some((fragment) => {
      const compact = normalizeIdentifier(fragment);
      return (
        /[A-Z]/u.test(compact) &&
        /\d/u.test(compact) &&
        (compact.includes("-") || compact.length >= 6)
      );
    });
}

function isSurroundingText(value: string): boolean {
  const trimmed = value.trim();
  return Boolean(trimmed) && !isListMarker(trimmed) && !/^(?:CIN|LLPIN)$/iu.test(trimmed);
}

interface SplitToken {
  value: string;
  extractedFromSurroundingText: boolean;
}

function splitLineTokens(value: string): SplitToken[] {
  const words = value
    .replace(/\b(CIN|LLPIN)\s*:/giu, "$1 ")
    .trim()
    .split(/\s+/u)
    .filter(Boolean);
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

  if (!fragments.some(isCompleteIdentifierToken)) {
    if (value.includes("\t")) {
      return value.split("\t").flatMap((part) => splitLineTokens(part));
    }
    return value ? [{ value, extractedFromSurroundingText: false }] : [];
  }

  const identifiers: string[] = [];
  let current = "";
  let hasSurroundingWords = false;

  for (const fragment of fragments) {
    if (!current) {
      current = fragment;
    } else if (isLikelyIdentifierToken(current)) {
      identifiers.push(current);
      current = fragment;
    } else if (isLikelyIdentifierToken(fragment)) {
      if (isBrokenIdentifierAttempt(current)) identifiers.push(current);
      else if (isSurroundingText(current)) hasSurroundingWords = true;
      identifiers.push(fragment);
      current = "";
    } else {
      current += ` ${fragment}`;
    }
  }

  if (current && isLikelyIdentifierToken(current)) identifiers.push(current);
  else if (current && identifiers.length > 0 && isBrokenIdentifierAttempt(current)) {
    identifiers.push(current);
  } else if (current && identifiers.length > 0 && isSurroundingText(current)) {
    hasSurroundingWords = true;
  }

  if (identifiers.length > 0) {
    const values =
      identifiers.length === 1 &&
      normalizeIdentifier(value) === normalizeIdentifier(identifiers[0]!)
        ? [value]
        : identifiers;
    return values.map((token) => ({
      value: token,
      extractedFromSurroundingText: hasSurroundingWords,
    }));
  }

  if (value.includes("\t")) {
    return value.split("\t").flatMap((part) => splitLineTokens(part));
  }

  return value ? [{ value, extractedFromSurroundingText: false }] : [];
}

export function splitInput(value: string): InputEntry[] {
  const entries: InputEntry[] = [];
  const firstOccurrence = new Map<string, { index: number; lineNumber: number }>();

  const addEntry = (
    original: string,
    entryLineNumber: number,
    extractedFromSurroundingText: boolean,
  ): void => {
    const normalized = normalizeIdentifier(original);
    if (!normalized) return;

    const first = firstOccurrence.get(normalized) ?? null;
    const index = entries.length;
    if (first === null) firstOccurrence.set(normalized, { index, lineNumber: entryLineNumber });

    entries.push({
      original,
      normalized,
      lineNumber: entryLineNumber,
      extractedFromSurroundingText,
      isDuplicate: first !== null,
      duplicateOfIndex: first?.index ?? null,
      duplicateOfLineNumber: first?.lineNumber ?? null,
    });
  };

  value.split(/\r\n|\r|\n/u).forEach((line, index) => {
    for (const segment of line.split(/[,;|\x2f]+/u)) {
      for (const token of splitLineTokens(segment)) {
        addEntry(token.value, index + 1, token.extractedFromSurroundingText);
      }
    }
  });
  return entries;
}
