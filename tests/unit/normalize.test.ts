import { describe, expect, it } from "vitest";
import { normalizeIdentifier, splitInput } from "../../src/lib/normalize";

describe("normalizeIdentifier", () => {
  it("trims, removes internal whitespace and zero-width characters, uppercases, and normalizes dashes", () => {
    expect(normalizeIdentifier("  aaa\u200B \u2011 1234\t")).toBe("AAA-1234");
    expect(normalizeIdentifier("x\uFEFFy\u200Dz")).toBe("XYZ");
  });

  it("strips a numbered-list prefix when there is no space after the dot", () => {
    expect(normalizeIdentifier("1.L17110MH1973PLC019786")).toBe("L17110MH1973PLC019786");
    expect(splitInput("1.L17110MH1973PLC019786")[0]?.normalized).toBe("L17110MH1973PLC019786");
  });

  it("strips wrapping parentheses and brackets plus trailing periods", () => {
    expect(normalizeIdentifier("(L17110MH1973PLC019786).")).toBe("L17110MH1973PLC019786");
    expect(normalizeIdentifier("[AAA-0001].")).toBe("AAA-0001");
  });
});

describe("splitInput", () => {
  it("splits supported separators, ignores blanks, tracks source lines, and retains original text", () => {
    expect(splitInput("  valid  ,\tsecond\r\n; third\n\n")).toEqual([
      {
        original: "  valid  ",
        normalized: "VALID",
        lineNumber: 1,
        extractedFromSurroundingText: false,
        isDuplicate: false,
        duplicateOfIndex: null,
        duplicateOfLineNumber: null,
      },
      {
        original: "second",
        normalized: "SECOND",
        lineNumber: 1,
        extractedFromSurroundingText: false,
        isDuplicate: false,
        duplicateOfIndex: null,
        duplicateOfLineNumber: null,
      },
      {
        original: " third",
        normalized: "THIRD",
        lineNumber: 2,
        extractedFromSurroundingText: false,
        isDuplicate: false,
        duplicateOfIndex: null,
        duplicateOfLineNumber: null,
      },
    ]);
  });

  it("flags duplicate normalized identifiers without dropping entries", () => {
    const entries = splitInput("AAA-1234\naaa \u2011 1234,AAA-1234");

    expect(entries).toHaveLength(3);
    expect(entries.map((entry) => entry.isDuplicate)).toEqual([false, true, true]);
    expect(entries.map((entry) => entry.duplicateOfIndex)).toEqual([null, 0, 0]);
    expect(entries.map((entry) => entry.duplicateOfLineNumber)).toEqual([null, 1, 1]);
  });

  it("strips list markers and matching quotes before parsing", () => {
    const entries = splitInput(`1. "L17110MH1973PLC019786"\n- 'AAA-0001'`);

    expect(entries.map((entry) => entry.normalized)).toEqual(["L17110MH1973PLC019786", "AAA-0001"]);
  });

  it("splits same-line identifiers while preserving spaced CIN segments", () => {
    const entries = splitInput("L 17110 MH 1973 PLC 019786 AAA-1234");

    expect(entries.map((entry) => entry.normalized)).toEqual(["L17110MH1973PLC019786", "AAA-1234"]);
  });

  it("joins internal spaces in a CIN when no complete identifier token is present", () => {
    const entries = splitInput("L17110MH1973PLC019 786");

    expect(entries.map((entry) => entry.normalized)).toEqual(["L17110MH1973PLC019786"]);
  });

  it("keeps a broken identifier before a later valid identifier", () => {
    const entries = splitInput("L17110MH197 AAA-1234");

    expect(entries.map((entry) => entry.normalized)).toEqual(["L17110MH197", "AAA-1234"]);
  });

  it("keeps a broken CIN after a valid LLPIN on the same line", () => {
    const entries = splitInput("AAA-1234 L17110MH197");

    expect(entries.map((entry) => entry.normalized)).toEqual(["AAA-1234", "L17110MH197"]);
  });

  it("keeps a broken CIN after a valid CIN on the same line", () => {
    const entries = splitInput("L17110MH1973PLC019786 U72200KA");

    expect(entries.map((entry) => entry.normalized)).toEqual(["L17110MH1973PLC019786", "U72200KA"]);
  });

  it("splits pipe and slash separators", () => {
    const entries = splitInput("AAA-0001|BBB-0002/CCC-0003");

    expect(entries.map((entry) => entry.normalized)).toEqual(["AAA-0001", "BBB-0002", "CCC-0003"]);
  });

  it("extracts identifiers beside company names and CIN/LLPIN labels", () => {
    const entries = splitInput(
      "Reliance Industries Limited\tL17110MH1973PLC019786\nCIN: L17110MH1973PLC019786.\nLLPIN AAA-1234",
    );

    expect(entries.map((entry) => entry.normalized)).toEqual([
      "L17110MH1973PLC019786",
      "L17110MH1973PLC019786",
      "AAA-1234",
    ]);
    expect(entries.map((entry) => entry.lineNumber)).toEqual([1, 2, 3]);
    expect(entries.map((entry) => entry.extractedFromSurroundingText)).toEqual([
      true,
      false,
      false,
    ]);
  });

  it("marks a valid LLPIN extracted from surrounding words", () => {
    const [entry] = splitInput("ABC-2024 Traders Private Limited");

    expect(entry?.normalized).toBe("ABC-2024");
    expect(entry?.extractedFromSurroundingText).toBe(true);
  });

  it("does not treat a company name with a year as a CIN attempt", () => {
    const entries = splitInput("Limited 2023 Holdings\tL17110MH1973PLC019786");

    expect(entries.map((entry) => entry.normalized)).toEqual(["L17110MH1973PLC019786"]);
  });

  it("splits malformed CIN-length candidates from following identifiers", () => {
    const entries = splitInput("L17110MH1973PLC01978 AAA-1234");

    expect(entries.map((entry) => entry.normalized)).toEqual(["L17110MH1973PLC01978", "AAA-1234"]);
  });

  it("ignores entries that normalize to blank", () => {
    expect(splitInput("''\nAAA-0001").map((entry) => entry.normalized)).toEqual(["AAA-0001"]);
  });

  it("keeps duplicate references tied to the original source line", () => {
    const entries = splitInput("AAA-0001,BBB-0001\nBBB-0001");

    expect(entries[2]?.duplicateOfIndex).toBe(1);
    expect(entries[2]?.duplicateOfLineNumber).toBe(1);
  });

  it("handles CR-only line endings", () => {
    expect(splitInput("one\rtwo").map((entry) => entry.lineNumber)).toEqual([1, 2]);
  });
});
