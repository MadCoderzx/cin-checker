import { normalizeIdentifier } from "./normalize";
import { formatConfusionHint } from "./validation";
import type { DecodedFields, IssuePosition, ParseResult, Segment, ValidationIssue } from "./types";

function makeIssue(
  code: string,
  position: IssuePosition,
  found: string,
  expected: string,
  message: string,
): ValidationIssue {
  return { code, position, found, expected, message };
}

export function parseLlpin(input: string): ParseResult {
  const identifier = normalizeIdentifier(input);
  const characters = Array.from(identifier);
  const errors: ValidationIssue[] = [];
  const expectedLength = 8;
  const nearMissParts = /^([A-Z]{2,4})-(\d{2,5})$/u.exec(identifier);
  const nearMissHyphenated =
    nearMissParts !== null && (nearMissParts[1]!.length !== 3 || nearMissParts[2]!.length !== 4);
  const missingHyphenOnly = /^[A-Z]{3}\d{4}$/u.test(identifier);

  if (nearMissHyphenated && nearMissParts) {
    const prefix = nearMissParts[1]!;
    const registrationNumber = nearMissParts[2]!;
    if (prefix.length !== 3) {
      errors.push(
        makeIssue(
          "llpin-prefix",
          [1, prefix.length],
          prefix,
          "3 letters",
          `LLPIN code needs 3 letters; found ${prefix.length}.`,
        ),
      );
    }
    if (registrationNumber.length !== 4) {
      const start = prefix.length + 2;
      const end = prefix.length + 1 + registrationNumber.length;
      errors.push(
        makeIssue(
          "llpin-registration-number",
          [start, end],
          registrationNumber,
          "4 digits",
          `LLPIN registration number needs 4 digits; found ${registrationNumber.length}.`,
        ),
      );
    }
  } else if (missingHyphenOnly) {
    errors.push(
      makeIssue(
        "llpin-missing-hyphen",
        4,
        characters[3]!,
        "Hyphen at position 4",
        `Missing hyphen: expected format ${characters.slice(0, 3).join("")}-${characters.slice(3).join("")}`,
      ),
    );
  } else if (characters.length !== expectedLength) {
    errors.push(
      makeIssue(
        "llpin-length",
        "length",
        `${characters.length} characters`,
        "8 characters",
        `LLPINs must be 8 characters long; this entry has ${characters.length}.`,
      ),
    );
  }

  if (!missingHyphenOnly && !nearMissHyphenated) {
    const hyphenPositions = characters.flatMap((character, index) =>
      character === "-" ? [index] : [],
    );
    if (!hyphenPositions.includes(3)) {
      errors.push(
        makeIssue(
          "llpin-missing-hyphen",
          4,
          characters[3] ?? "missing",
          "Hyphen at position 4",
          "Position 4 must be a hyphen; one is missing.",
        ),
      );
    }
    for (const hyphenPosition of hyphenPositions) {
      if (hyphenPosition !== 3) {
        errors.push(
          makeIssue(
            "llpin-misplaced-hyphen",
            hyphenPosition + 1,
            "-",
            "Hyphen at position 4",
            `The hyphen must be at position 4, not position ${hyphenPosition + 1}.`,
          ),
        );
      }
    }

    characters.forEach((character, index) => {
      if (!/^[A-Z0-9-]$/.test(character)) {
        errors.push(
          makeIssue(
            "illegal-character",
            index + 1,
            character,
            "ASCII letter, digit, or hyphen",
            `Position ${index + 1} contains an illegal character.`,
          ),
        );
      }
    });

    const prefix = characters.slice(0, 3).join("");
    const registrationNumber = characters.slice(4, 8).join("");
    if (!/^[A-Z]{3}$/.test(prefix)) {
      errors.push(
        makeIssue(
          "llpin-prefix",
          [1, 3],
          prefix,
          "3 letters",
          `Positions 1–3 must be three letters.${formatConfusionHint(prefix, "letter")}`,
        ),
      );
    }
    if (!/^\d{4}$/.test(registrationNumber)) {
      errors.push(
        makeIssue(
          "llpin-registration-number",
          [5, 8],
          registrationNumber,
          "4 digits",
          `Positions 5–8 must be four digits.${formatConfusionHint(registrationNumber, "digit")}`,
        ),
      );
    }
  }

  const segmentDefinitions: Array<{ name: string; start: number; end: number }> = [
    { name: "LLP code", start: 1, end: 3 },
    { name: "Separator", start: 4, end: 4 },
    { name: "Registration number", start: 5, end: 8 },
  ];
  const segments: Segment[] =
    missingHyphenOnly || nearMissHyphenated
      ? []
      : segmentDefinitions.map(({ name, start, end }) => ({
          name,
          position: [start, end],
          value: characters.slice(start - 1, end).join(""),
          valid: !errors.some((error) => {
            if (error.position === "length") return false;
            if (Array.isArray(error.position))
              return error.position[0] <= end && error.position[1] >= start;
            return error.position >= start && error.position <= end;
          }),
        }));

  const valid = errors.length === 0;
  const decoded: DecodedFields = {
    entityType: "LLP",
    listingStatus: "Not applicable",
    state: "Not in LLPIN",
    year: "Not in LLPIN",
    companyType: "Not in LLPIN",
    industryCode: null,
    registrationNumber: nearMissParts
      ? /^\d{4}$/u.test(nearMissParts[2]!)
        ? nearMissParts[2]!
        : null
      : missingHyphenOnly
        ? characters.slice(3).join("")
        : /^\d{4}$/u.test(characters.slice(4, 8).join(""))
          ? characters.slice(4, 8).join("")
          : null,
  };

  return {
    identifier,
    kind: "LLPIN",
    status: valid ? "valid" : "invalid",
    valid,
    decoded,
    segments,
    errors,
    warnings: [],
  };
}
