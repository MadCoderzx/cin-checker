import { isLlpinShaped, normalizeIdentifier } from "./normalize";
import { parseCin } from "./parseCin";
import { parseLlpin } from "./parseLlpin";
import type { DecodedFields, IdentifierKind, ParseResult, ValidationIssue } from "./types";

const EMPTY_DECODED_FIELDS: DecodedFields = {
  entityType: null,
  listingStatus: null,
  state: null,
  year: null,
  companyType: null,
  industryCode: null,
  registrationNumber: null,
};

const NEAR_MISS_LLPIN_PATTERN = /^[A-Z]{2,4}-\d{2,5}$/u;

export function classifyIdentifier(input: string): IdentifierKind {
  const identifier = normalizeIdentifier(input);
  const characterCount = Array.from(identifier).length;
  if (/^F\d{5}$/.test(identifier)) return "FCRN";
  if (isLlpinShaped(identifier) || NEAR_MISS_LLPIN_PATTERN.test(identifier)) return "LLPIN";
  if (characterCount >= 18 && !/\d/u.test(identifier)) return "unknown";
  if (
    characterCount === 21 ||
    (characterCount >= 18 && /^[A-Z0-9-]+$/u.test(identifier)) ||
    (characterCount > 8 && /^[LU]/u.test(identifier))
  ) {
    return "CIN";
  }
  return "unknown";
}

function makeNotice(
  identifier: string,
  kind: "FCRN" | "unknown",
  issue: ValidationIssue,
): ParseResult {
  return {
    identifier,
    kind,
    status: "invalid",
    valid: false,
    decoded: { ...EMPTY_DECODED_FIELDS },
    segments: [],
    errors: [issue],
    warnings: [],
  };
}

export function parseIdentifier(
  input: string,
  currentYear: number,
  extractedFromSurroundingText = false,
): ParseResult {
  const identifier = normalizeIdentifier(input);
  const kind = classifyIdentifier(identifier);
  let result: ParseResult;

  if (kind === "CIN") result = parseCin(identifier, currentYear);
  else if (kind === "LLPIN") result = parseLlpin(identifier);
  else if (kind === "FCRN") {
    result = makeNotice(identifier, kind, {
      code: "fcrn-not-cin",
      position: [1, 6],
      found: identifier,
      expected: "CIN or LLPIN",
      message: `${identifier} matches the FCRN format. An FCRN identifies a foreign company; it is not a CIN or LLPIN.`,
    });
  } else {
    result = makeNotice(identifier, kind, {
      code: "not-cin-or-llpin",
      position: "length",
      found: identifier,
      expected: "21-character CIN or 3-letter-4-digit LLPIN",
      message: "Not a CIN or LLPIN.",
    });
  }

  if (extractedFromSurroundingText && result.valid && (kind === "CIN" || kind === "LLPIN")) {
    return {
      ...result,
      warnings: [
        ...result.warnings,
        {
          code: "extracted-from-surrounding-text",
          position: "length",
          found: identifier,
          message:
            "Identifier extracted from surrounding text; double-check that this is not a false positive.",
        },
      ],
    };
  }

  return result;
}
