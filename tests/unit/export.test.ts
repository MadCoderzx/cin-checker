import { describe, expect, it } from "vitest";
import { exportResultsCsv } from "../../src/lib/export";
import { parseIdentifier } from "../../src/lib/classify";

describe("exportResultsCsv", () => {
  it("quotes and escapes CSV fields and neutralizes spreadsheet formulas", () => {
    const valid = parseIdentifier("AAA-1234", 2026);
    const formula = parseIdentifier("=1+1", 2026);
    formula.identifier = '=1+1,"quoted"\r\nnext';

    const csv = exportResultsCsv([valid, formula]);

    expect(csv.startsWith('"Identifier","Kind","Status"')).toBe(true);
    expect(csv).toContain('"\'=1+1,""quoted""\r\nnext"');
    expect(csv.split("\r\n")[0]?.split(",")).toHaveLength(12);
  });

  it("exports validation errors and warnings as joined, escaped cells", () => {
    const warning = parseIdentifier("L17110MH1973PTC000000", 2026);

    expect(warning.valid).toBe(true);
    expect(warning.warnings).toHaveLength(2);
    expect(exportResultsCsv([warning])).toContain("Listed status with PTC is unusual");
    expect(exportResultsCsv([warning])).toContain("registration number is 000000");
    expect(exportResultsCsv([parseIdentifier("F01234", 2026)])).toContain(
      "identifies a foreign company",
    );
  });

  it.each(["=SUM(A1:A2)", "+1+1", "-1+1", "@SUM(A1)", "  =1+1"])(
    "protects formula-leading cell %s",
    (identifier) => {
      const result = parseIdentifier(identifier, 2026);
      result.identifier = identifier;
      expect(exportResultsCsv([result])).toContain(`"'${identifier.replace(/"/g, '""')}"`);
    },
  );
});
