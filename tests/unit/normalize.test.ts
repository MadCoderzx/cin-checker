import { describe, expect, it } from "vitest";
import { normalizeIdentifier, splitInput } from "../../src/lib/normalize";

describe("normalizeIdentifier", () => {
  it("trims, removes internal whitespace and zero-width characters, uppercases, and normalizes dashes", () => {
    expect(normalizeIdentifier("  aaa\u200B \u2011 1234\t")).toBe("AAA-1234");
    expect(normalizeIdentifier("x\uFEFFy\u200Dz")).toBe("XYZ");
  });
});

describe("splitInput", () => {
  it("splits supported separators, ignores blanks, tracks source lines, and retains original text", () => {
    expect(splitInput("  valid  ,\tsecond\r\n; third\n\n")).toEqual([
      {
        original: "  valid  ",
        normalized: "VALID",
        lineNumber: 1,
        isDuplicate: false,
        duplicateOfIndex: null,
      },
      {
        original: "second",
        normalized: "SECOND",
        lineNumber: 1,
        isDuplicate: false,
        duplicateOfIndex: null,
      },
      {
        original: " third",
        normalized: "THIRD",
        lineNumber: 2,
        isDuplicate: false,
        duplicateOfIndex: null,
      },
    ]);
  });

  it("flags duplicate normalized identifiers without dropping entries", () => {
    const entries = splitInput("AAA-1234\naaa \u2011 1234,AAA-1234");

    expect(entries).toHaveLength(3);
    expect(entries.map((entry) => entry.isDuplicate)).toEqual([false, true, true]);
    expect(entries.map((entry) => entry.duplicateOfIndex)).toEqual([null, 0, 0]);
  });

  it("handles CR-only line endings", () => {
    expect(splitInput("one\rtwo").map((entry) => entry.lineNumber)).toEqual([1, 2]);
  });
});
