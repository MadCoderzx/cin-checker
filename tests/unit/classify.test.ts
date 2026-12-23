import { describe, expect, it } from "vitest";
import { classifyIdentifier, parseIdentifier } from "../../src/lib/classify";

describe("classifyIdentifier", () => {
  it("routes CINs, LLPINs, FCRNs, and unrecognizable inputs", () => {
    expect(classifyIdentifier("L17110MH1973PLC019786")).toBe("CIN");
    expect(classifyIdentifier("AAA-1234")).toBe("LLPIN");
    expect(classifyIdentifier("AAA1234")).toBe("LLPIN");
    expect(classifyIdentifier("AAA--123")).toBe("LLPIN");
    expect(classifyIdentifier("AAA-ABCD")).toBe("LLPIN");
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

  it("provides a clear result for unrecognizable symbols", () => {
    expect(parseIdentifier("!!!", 2026).errors[0]?.message).toBe("Not a CIN or LLPIN.");
    expect(parseIdentifier("hello", 2026).errors[0]?.message).toBe("Not a CIN or LLPIN.");
  });
});
