export type IdentifierKind = "CIN" | "LLPIN" | "FCRN" | "unknown";
export type ResultStatus = "valid" | "invalid";
export type IssuePosition = number | [start: number, end: number] | "length";

export interface ValidationIssue {
  code: string;
  position: IssuePosition;
  found: string;
  expected: string;
  message: string;
}

export interface ValidationWarning {
  code: string;
  position: IssuePosition;
  found: string;
  message: string;
}

export interface Segment {
  name: string;
  position: [start: number, end: number];
  value: string;
  valid: boolean;
}

export interface DecodedFields {
  entityType: string | null;
  listingStatus: string | null;
  state: string | null;
  year: number | string | null;
  companyType: string | null;
  industryCode: string | null;
  registrationNumber: string | null;
}

export interface ParseResult {
  identifier: string;
  kind: IdentifierKind;
  status: ResultStatus;
  valid: boolean;
  decoded: DecodedFields;
  segments: Segment[];
  errors: ValidationIssue[];
  warnings: ValidationWarning[];
}

export interface InputEntry {
  original: string;
  normalized: string;
  lineNumber: number;
  extractedFromSurroundingText: boolean;
  isDuplicate: boolean;
  duplicateOfIndex: number | null;
  duplicateOfLineNumber: number | null;
}
