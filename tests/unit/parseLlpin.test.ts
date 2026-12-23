import { describe, expect, it } from "vitest";
import { parseLlpin } from "../../src/lib/parseLlpin";

describe("parseLlpin", () => {
  it("accepts a valid LLPIN without inferring unencoded fields", () => {
    const result = parseLlpin("AAA-1234");

    expect(result.valid).toBe(true);
    expect(result.decoded).toEqual({
      entityType: "LLP",
      listingStatus: "Not applicable",
      state: "Not in LLPIN",
      year: "Not in LLPIN",
      companyType: "Not in LLPIN",
      industryCode: null,
      registrationNumber: "1234",
    });
  });

  it("preserves leading zeroes in the LLPIN registration number as a string", () => {
    const registrationNumber = parseLlpin("AAA-0001").decoded.registrationNumber;

    expect(registrationNumber).toBe("0001");
    expect(typeof registrationNumber).toBe("string");
  });

  it("reports a single clear error when the only defect is a missing hyphen", () => {
    const result = parseLlpin("AAA1234");

    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject({
      code: "llpin-missing-hyphen",
      position: 4,
      message: "Missing hyphen: expected format AAA-1234",
    });
    expect(result.decoded.registrationNumber).toBe("1234");
    expect(result.segments).toEqual([]);
  });

  it("reports missing fields for an empty direct parser input", () => {
    const result = parseLlpin("");

    expect(result.errors.find((error) => error.code === "llpin-missing-hyphen")?.found).toBe(
      "missing",
    );
    expect(result.errors.some((error) => error.code === "llpin-prefix")).toBe(true);
    expect(result.errors.some((error) => error.code === "llpin-registration-number")).toBe(true);
  });

  it("reports a misplaced hyphen, invalid prefix, invalid digits, and illegal characters", () => {
    const result = parseLlpin("AA-1B!234");
    const codes = result.errors.map((error) => error.code);

    expect(codes).toContain("llpin-length");
    expect(codes).toContain("llpin-misplaced-hyphen");
    expect(codes).toContain("llpin-prefix");
    expect(codes).toContain("llpin-registration-number");
    expect(codes).toContain("illegal-character");
  });

  it("reports an extra hyphen even when the position-four separator is present", () => {
    const result = parseLlpin("AAA--123");

    expect(result.errors.filter((error) => error.code === "llpin-misplaced-hyphen")).toHaveLength(
      1,
    );
    expect(result.errors.find((error) => error.code === "llpin-misplaced-hyphen")?.position).toBe(
      5,
    );
  });

  it("hints at possible O/0 and I/1 confusion without correcting the input", () => {
    const result = parseLlpin("A1O-12O4");

    expect(result.identifier).toBe("A1O-12O4");
    expect(result.errors.find((error) => error.code === "llpin-prefix")?.message).not.toContain(
      "O/0",
    );
    expect(result.errors.find((error) => error.code === "llpin-prefix")?.message).toContain("I/1");
    expect(
      result.errors.find((error) => error.code === "llpin-registration-number")?.message,
    ).toContain("O/0");
    expect(
      result.errors.find((error) => error.code === "llpin-registration-number")?.message,
    ).not.toContain("I/1");
  });

  it("retains I/1 look-alikes instead of correcting them", () => {
    const result = parseLlpin("AAA-1I34");

    expect(result.identifier).toBe("AAA-1I34");
    expect(
      result.errors.find((error) => error.code === "llpin-registration-number")?.message,
    ).toContain("I/1");
  });
});
