import { describe, expect, it } from "vitest";
import { exportResultsCsv } from "../../src/lib/export";
import { parseIdentifier } from "../../src/lib/classify";

describe("exportResultsCsv", () => {
  it("quotes and escapes CSV fields and neutralizes spreadsheet formulas", () => {
    const valid = parseIdentifier("AAA-1234", 2026);
    const formula = parseIdentifier("=1+1", 2026);
    formula.identifier = '=1+1,"quoted"\r\nnext';

    const csv = exportResultsCsv([
      { lineNumber: 2, result: valid },
      { lineNumber: 3, result: formula },
    ]);

    expect(csv.startsWith('\uFEFF"Line","Identifier","Kind","Status"')).toBe(true);
    expect(csv).toContain('"\'=1+1,""quoted""\r\nnext"');
    expect(csv.split("\r\n")[0]?.split(",")).toHaveLength(13);
    expect(csv).toContain('"2","AAA-1234","LLPIN","valid","LLP"');
  });

  it("exports validation errors and warnings as joined, escaped cells", () => {
    const warning = parseIdentifier("L17110MH1973PTC000000", 2026);

    expect(warning.valid).toBe(true);
    expect(warning.warnings).toHaveLength(2);
    expect(exportResultsCsv([{ lineNumber: 8, result: warning }])).toContain(
      "Listed status with PTC is unusual",
    );
    expect(exportResultsCsv([{ lineNumber: 8, result: warning }])).toContain(
      "registration number is 000000",
    );
    expect(
      exportResultsCsv([{ lineNumber: 9, result: parseIdentifier("F01234", 2026) }]),
    ).toContain("identifies a foreign company");
    expect(
      exportResultsCsv([
        { lineNumber: 10, result: parseIdentifier("L17110MH1973PLC019786", 2026) },
      ]),
    ).toContain('"10","L17110MH1973PLC019786","CIN","valid","Company"');
  });

  it("marks long digitless tokens as unrecognised entities", () => {
    const result = parseIdentifier("Reliance Industries", 2026);

    expect(result.kind).toBe("unknown");
    expect(exportResultsCsv([{ lineNumber: 11, result }])).toContain(
      '"11","RELIANCEINDUSTRIES","unknown","invalid","Unrecognised"',
    );
  });

  it.each(["=SUM(A1:A2)", "+1+1", "-1+1", "@SUM(A1)", "  =1+1"])(
    "protects formula-leading cell %s",
    (identifier) => {
      const result = parseIdentifier(identifier, 2026);
      result.identifier = identifier;
      expect(exportResultsCsv([{ lineNumber: 1, result }])).toContain(
        `"'${identifier.replace(/"/g, '""')}"`,
      );
    },
  );
});
