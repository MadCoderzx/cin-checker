import { describe, expect, it } from "vitest";
import { COMPANY_TYPES, STATE_CODES } from "../../src/lib/codes";
import { parseCin } from "../../src/lib/parseCin";

const CURRENT_YEAR = 2026;
const VALID_CIN = "L17110MH1973PLC019786";

describe("parseCin", () => {
  it("decodes the supplied valid fixture", () => {
    const result = parseCin(VALID_CIN, CURRENT_YEAR);

    expect(result.valid).toBe(true);
    expect(result.decoded).toEqual({
      entityType: "Public limited",
      listingStatus: "Listed",
      state: "Maharashtra",
      year: 1973,
      companyType: "Public limited",
      industryCode: "17110",
      registrationNumber: "019786",
    });
    expect(result.segments).toHaveLength(6);
  });

  it("preserves leading zeroes in registration numbers as a string", () => {
    const registrationNumber = parseCin("U17110MH1973PLC000123", CURRENT_YEAR).decoded
      .registrationNumber;

    expect(registrationNumber).toBe("000123");
    expect(typeof registrationNumber).toBe("string");
  });

  it("suggests look-alike checks without changing the identifier", () => {
    const identifier = "L17110MH19O3PLC019786";
    const result = parseCin(identifier, CURRENT_YEAR);

    expect(result.identifier).toBe(identifier);
    expect(result.errors.find((error) => error.code === "year-format")?.message).toContain("O/0");
  });

  it("reports wrong length and does not decode shifted segments", () => {
    const result = parseCin("L17110MH1973PLC01978", CURRENT_YEAR);

    expect(result.errors).toContainEqual(
      expect.objectContaining({
        code: "cin-length",
        position: "length",
        found: "20 characters",
        expected: "21 characters",
      }),
    );
    expect(result.segments).toEqual([]);
    expect(result.decoded.state).toBeNull();
  });

  it("reports every fixed-width field error and illegal character", () => {
    const result = parseCin("X17O10XX18I9ZZZ01I78O", CURRENT_YEAR);
    const errorCodes = result.errors.map((error) => error.code);

    expect(errorCodes).toContain("listing-code");
    expect(errorCodes).toContain("industry-code");
    expect(errorCodes).toContain("state-code");
    expect(errorCodes).toContain("year-format");
    expect(errorCodes).toContain("company-type");
    expect(errorCodes).toContain("registration-number");
    expect(result.errors.filter((error) => error.code === "illegal-character")).toHaveLength(0);
    expect(result.errors.find((error) => error.code === "industry-code")?.message).toContain("O/0");
    expect(result.errors.find((error) => error.code === "year-format")?.message).toContain("I/1");
    expect(result.errors.find((error) => error.code === "industry-code")?.message).not.toContain(
      "I/1",
    );
    expect(result.errors.find((error) => error.code === "year-format")?.message).not.toContain(
      "O/0",
    );
  });

  it("reports illegal punctuation without suppressing field errors", () => {
    const result = parseCin("L17110-M1973PLC019786", CURRENT_YEAR);

    expect(result.errors.some((error) => error.code === "illegal-character")).toBe(true);
    expect(result.errors.some((error) => error.code === "state-code")).toBe(true);
  });

  it("hints at possible character confusion in letter-coded fields", () => {
    const listingError = parseCin("117110MH1973PLC019786", CURRENT_YEAR).errors.find(
      (error) => error.code === "listing-code",
    );
    const stateError = parseCin("U17110M11973PLC019786", CURRENT_YEAR).errors.find(
      (error) => error.code === "state-code",
    );
    const companyTypeError = parseCin("U17110MH1973P0C019786", CURRENT_YEAR).errors.find(
      (error) => error.code === "company-type",
    );

    expect(listingError?.message).not.toContain("I/1");
    expect(stateError?.message).toContain("I/1");
    expect(companyTypeError?.message).toContain("O/0");
  });

  it("keeps character positions aligned when an illegal Unicode character is present", () => {
    const result = parseCin("U17110😀H1973PLC019786", CURRENT_YEAR);

    expect(result.errors.find((error) => error.code === "illegal-character")?.position).toBe(7);
    expect(result.errors.find((error) => error.code === "state-code")?.found).toBe("😀H");
    expect(result.segments.find((segment) => segment.name === "Year")?.value).toBe("1973");
  });

  it("enforces inclusive year boundaries and future-year errors", () => {
    expect(parseCin("U17110MH1850PLC019786", CURRENT_YEAR).errors).toEqual([]);
    expect(parseCin("U17110MH2026PLC019786", CURRENT_YEAR).errors).toEqual([]);
    expect(parseCin("U17110MH1849PLC019786", CURRENT_YEAR).errors[0]?.code).toBe("year-too-early");
    expect(parseCin("L17110MH2099PLC019786", CURRENT_YEAR).errors[0]?.code).toBe("future-year");
  });

  it("emits each specified warning without invalidating the CIN", () => {
    for (const companyType of ["PTC", "OPC", "ULT"]) {
      const result = parseCin(`L17110MH1973${companyType}019786`, CURRENT_YEAR);
      expect(result.valid).toBe(true);
      expect(result.warnings.some((warning) => warning.code === "listing-type-combination")).toBe(
        true,
      );
    }

    const zeroRegistration = parseCin("U17110MH1973PLC000000", CURRENT_YEAR);
    expect(zeroRegistration.valid).toBe(true);
    expect(zeroRegistration.warnings.map((warning) => warning.code)).toContain(
      "zero-registration-number",
    );

    const preActOpc = parseCin("U17110MH2012OPC019786", CURRENT_YEAR);
    expect(preActOpc.valid).toBe(true);
    expect(preActOpc.warnings.map((warning) => warning.code)).toContain("opc-before-introduction");
    expect(
      preActOpc.warnings.find((warning) => warning.code === "opc-before-introduction")?.message,
    ).toContain("introduced in 2013");
  });

  it("recognizes every supplied company type and state code", () => {
    for (const [code, label] of Object.entries(COMPANY_TYPES)) {
      const result = parseCin(`U17110MH1973${code}019786`, CURRENT_YEAR);
      expect(result.errors).toEqual([]);
      expect(result.decoded.companyType).toBe(label);
    }

    for (const [code, name] of Object.entries(STATE_CODES)) {
      const result = parseCin(`U17110${code}1973PLC019786`, CURRENT_YEAR);
      expect(result.errors).toEqual([]);
      expect(result.decoded.state).toBe(name);
    }
  });

  it("rejects an invalid injected current year", () => {
    expect(() => parseCin(VALID_CIN, 1849)).toThrow(RangeError);
    expect(() => parseCin(VALID_CIN, 2026.5)).toThrow(RangeError);
  });
});
