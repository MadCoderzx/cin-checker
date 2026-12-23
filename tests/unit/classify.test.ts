import { describe, expect, it } from "vitest";
import { classifyIdentifier, parseIdentifier } from "../../src/lib/classify";
import { splitInput } from "../../src/lib/normalize";

describe("classifyIdentifier", () => {
  it("routes CINs, LLPINs, FCRNs, and unrecognizable inputs", () => {
    expect(classifyIdentifier("L17110MH1973PLC019786")).toBe("CIN");
    expect(classifyIdentifier("L17110MH1973PLC01978")).toBe("CIN");
    expect(classifyIdentifier("123456789012345678")).toBe("CIN");
    expect(classifyIdentifier("L123456789")).toBe("CIN");
    expect(classifyIdentifier("ABCDEFGHI")).toBe("unknown");
    expect(classifyIdentifier("Reliance Industries")).toBe("unknown");
    expect(classifyIdentifier("AAA-1234")).toBe("LLPIN");
    expect(classifyIdentifier("AAA1234")).toBe("LLPIN");
    expect(classifyIdentifier("AAA-12345")).toBe("LLPIN");
    expect(classifyIdentifier("AA-12345")).toBe("LLPIN");
    expect(classifyIdentifier("AA-123456")).toBe("LLPIN");
    expect(classifyIdentifier("AAA-123")).toBe("LLPIN");
    expect(classifyIdentifier("AA-1234")).toBe("LLPIN");
    expect(classifyIdentifier("ABCD-12345")).toBe("LLPIN");
    expect(classifyIdentifier("AAA--123")).toBe("LLPIN");
    expect(classifyIdentifier("AAA--1234")).toBe("LLPIN");
    expect(classifyIdentifier("AAA-ABCD")).toBe("LLPIN");
    expect(classifyIdentifier("A12-1234")).toBe("unknown");
    expect(classifyIdentifier("AAA-123")).toBe("LLPIN");
    expect(classifyIdentifier("AA-1234")).toBe("LLPIN");
    expect(classifyIdentifier("A1-23456")).toBe("unknown");
    expect(classifyIdentifier("AB-1A3BC")).toBe("unknown");
    expect(classifyIdentifier("ABC123")).toBe("unknown");
    expect(classifyIdentifier("---")).toBe("unknown");
    expect(classifyIdentifier("F01234")).toBe("FCRN");
    expect(classifyIdentifier("hello")).toBe("unknown");
    expect(classifyIdentifier("!!!")).toBe("unknown");
  });
});

describe("parseIdentifier", () => {
  it("explains that FCRN-like input is not a CIN or LLPIN", () => {
    const result = parseIdentifier("F01234", 2026);

    expect(result.valid).toBe(false);
    expect(result.kind).toBe("FCRN");
    expect(result.errors[0]?.message).toContain("identifies a foreign company");
    expect(result.errors[0]?.message).toContain("not a CIN or LLPIN");
  });

  it("preserves malformed short identifiers as LLPIN validation attempts", () => {
    expect(parseIdentifier("AAA1234", 2026).errors.map((error) => error.code)).toContain(
      "llpin-missing-hyphen",
    );
  });

  it("gives near-miss LLPINs specific letter-count and digit-count errors", () => {
    const shortRegistration = parseIdentifier("AAA-123", 2026);
    const shortPrefix = parseIdentifier("AA-1234", 2026);

    expect(shortRegistration.kind).toBe("LLPIN");
    expect(shortRegistration.errors).toHaveLength(1);
    expect(shortRegistration.errors[0]?.message).toContain("needs 4 digits");
    expect(shortPrefix.kind).toBe("LLPIN");
    expect(shortPrefix.errors).toHaveLength(1);
    expect(shortPrefix.errors[0]?.message).toContain("needs 3 letters");
  });

  it("warns when a valid identifier is extracted from surrounding company text", () => {
    const [entry] = splitInput("Reliance Industries L17110MH1973PLC019786");
    const result = parseIdentifier(entry!.normalized, 2026, entry!.extractedFromSurroundingText);
    const [llpinEntry] = splitInput("ABC-2024 Traders Private Limited");
    const llpinResult = parseIdentifier(
      llpinEntry!.normalized,
      2026,
      llpinEntry!.extractedFromSurroundingText,
    );

    expect(result.valid).toBe(true);
    expect(result.warnings).toContainEqual(
      expect.objectContaining({
        code: "extracted-from-surrounding-text",
        message: expect.stringContaining("double-check"),
      }),
    );
    expect(llpinResult.valid).toBe(true);
    expect(llpinResult.warnings.map((warning) => warning.code)).toContain(
      "extracted-from-surrounding-text",
    );
  });

  it("provides a clear result for unrecognizable symbols", () => {
    expect(parseIdentifier("!!!", 2026).errors[0]?.message).toBe("Not a CIN or LLPIN.");
    expect(parseIdentifier("hello", 2026).errors[0]?.message).toBe("Not a CIN or LLPIN.");
    expect(parseIdentifier("Reliance Industries", 2026).kind).toBe("unknown");
  });
});
