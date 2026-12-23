import { COMPANY_TYPES, STATE_CODES } from "./codes";
import { normalizeIdentifier } from "./normalize";
import { formatConfusionHint } from "./validation";
import type {
  DecodedFields,
  IssuePosition,
  ParseResult,
  Segment,
  ValidationIssue,
  ValidationWarning,
} from "./types";

const EMPTY_DECODED_FIELDS: DecodedFields = {
  entityType: null,
  listingStatus: null,
  state: null,
  year: null,
  companyType: null,
  industryCode: null,
  registrationNumber: null,
};

function makeIssue(
  code: string,
  position: IssuePosition,
  found: string,
  expected: string,
  message: string,
): ValidationIssue {
  return { code, position, found, expected, message };
}

function isPositionInRange(position: IssuePosition, start: number, end: number): boolean {
  if (position === "length") return false;
  if (Array.isArray(position)) return position[0] <= end && position[1] >= start;
  return position >= start && position <= end;
}

export function parseCin(input: string, currentYear: number): ParseResult {
  if (!Number.isInteger(currentYear) || currentYear < 1850) {
    throw new RangeError("currentYear must be an integer of at least 1850");
  }

  const identifier = normalizeIdentifier(input);
  const characters = Array.from(identifier);
  const errors: ValidationIssue[] = [];
  const warnings: ValidationWarning[] = [];
  const decoded: DecodedFields = { ...EMPTY_DECODED_FIELDS };
  let segments: Segment[] = [];

  if (characters.length !== 21) {
    errors.push(
      makeIssue(
        "cin-length",
        "length",
        `${characters.length} characters`,
        "21 characters",
        `CINs must be 21 characters long; this entry has ${characters.length}.`,
      ),
    );
  }

  characters.forEach((character, index) => {
    if (!/^[A-Z0-9]$/.test(character)) {
      errors.push(
        makeIssue(
          "illegal-character",
          index + 1,
          character,
          "ASCII letter or digit",
          `Position ${index + 1} contains an illegal character.`,
        ),
      );
    }
  });

  if (characters.length === 21) {
    const listing = characters.slice(0, 1).join("");
    const industryCode = characters.slice(1, 6).join("");
    const stateCode = characters.slice(6, 8).join("");
    const yearText = characters.slice(8, 12).join("");
    const companyTypeCode = characters.slice(12, 15).join("");
    const registrationNumber = characters.slice(15, 21).join("");

    if (listing !== "L" && listing !== "U") {
      errors.push(
        makeIssue(
          "listing-code",
          1,
          listing,
          "L or U",
          `Position 1 must be L (listed) or U (unlisted), not "${listing}".`,
        ),
      );
    } else {
      decoded.listingStatus = listing === "L" ? "Listed" : "Unlisted";
    }

    if (!/^\d{5}$/.test(industryCode)) {
      const hint = formatConfusionHint(industryCode, "digit");
      errors.push(
        makeIssue(
          "industry-code",
          [2, 6],
          industryCode,
          "5 digits",
          `Positions 2–6 must be a 5-digit industry code.${hint}`,
        ),
      );
    } else {
      decoded.industryCode = industryCode;
    }

    if (!(stateCode in STATE_CODES)) {
      errors.push(
        makeIssue(
          "state-code",
          [7, 8],
          stateCode,
          "Known state/UT code",
          `Positions 7–8 contain unknown state/UT code "${stateCode}".${formatConfusionHint(stateCode, "letter")}`,
        ),
      );
    } else {
      decoded.state = STATE_CODES[stateCode as keyof typeof STATE_CODES];
    }

    if (!/^\d{4}$/.test(yearText)) {
      const hint = formatConfusionHint(yearText, "digit");
      errors.push(
        makeIssue(
          "year-format",
          [9, 12],
          yearText,
          `4-digit year from 1850 through ${currentYear}`,
          `Positions 9–12 must be a four-digit year.${hint}`,
        ),
      );
    } else {
      const year = Number(yearText);
      if (year < 1850) {
        errors.push(
          makeIssue(
            "year-too-early",
            [9, 12],
            yearText,
            `Year from 1850 through ${currentYear}`,
            `Year ${yearText} is before the supported minimum year 1850.`,
          ),
        );
      } else if (year > currentYear) {
        errors.push(
          makeIssue(
            "future-year",
            [9, 12],
            yearText,
            `Year from 1850 through ${currentYear}`,
            `Year ${yearText} is in the future.`,
          ),
        );
      } else {
        decoded.year = year;
      }
    }

    if (!(companyTypeCode in COMPANY_TYPES)) {
      errors.push(
        makeIssue(
          "company-type",
          [13, 15],
          companyTypeCode,
          "Known company type code",
          `Positions 13–15 contain unknown company type "${companyTypeCode}".${formatConfusionHint(companyTypeCode, "letter")}`,
        ),
      );
    } else {
      decoded.companyType = COMPANY_TYPES[companyTypeCode as keyof typeof COMPANY_TYPES];
      decoded.entityType = decoded.companyType;
    }

    if (!/^\d{6}$/.test(registrationNumber)) {
      const hint = formatConfusionHint(registrationNumber, "digit");
      errors.push(
        makeIssue(
          "registration-number",
          [16, 21],
          registrationNumber,
          "6 digits",
          `Positions 16–21 must be a 6-digit registration number.${hint}`,
        ),
      );
    } else {
      decoded.registrationNumber = registrationNumber;
    }

    if (
      listing === "L" &&
      (companyTypeCode === "PTC" || companyTypeCode === "OPC" || companyTypeCode === "ULT")
    ) {
      warnings.push({
        code: "listing-type-combination",
        position: [1, 15],
        found: `${listing}${companyTypeCode}`,
        message: `Listed status with ${companyTypeCode} is unusual; verify the source identifier.`,
      });
    }

    if (registrationNumber === "000000") {
      warnings.push({
        code: "zero-registration-number",
        position: [16, 21],
        found: registrationNumber,
        message: "The registration number is 000000; verify the source identifier.",
      });
    }

    if (/^\d{4}$/.test(yearText) && Number(yearText) < 2013 && companyTypeCode === "OPC") {
      warnings.push({
        code: "opc-before-introduction",
        position: [9, 12],
        found: yearText,
        message: `OPC is encoded with year ${yearText}, before One Person Companies were introduced in 2013; verify the source identifier.`,
      });
    }

    const segmentDefinitions: Array<{ name: string; start: number; end: number }> = [
      { name: "Listing", start: 1, end: 1 },
      { name: "Industry code", start: 2, end: 6 },
      { name: "State", start: 7, end: 8 },
      { name: "Year", start: 9, end: 12 },
      { name: "Company type", start: 13, end: 15 },
      { name: "Registration number", start: 16, end: 21 },
    ];

    segments = segmentDefinitions.map(({ name, start, end }) => ({
      name,
      position: [start, end],
      value: characters.slice(start - 1, end).join(""),
      valid: !errors.some((error) => isPositionInRange(error.position, start, end)),
    }));
  }

  const valid = errors.length === 0;
  return {
    identifier,
    kind: "CIN",
    status: valid ? "valid" : "invalid",
    valid,
    decoded,
    segments,
    errors,
    warnings,
  };
}
