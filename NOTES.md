# Verification notes

## Implemented format rules

The checker validates the following formats:

- **CIN:** exactly 21 characters: listing letter (`L` or `U`), five-digit industry code, two-character state/UT code, four-digit incorporation year (1850 through the injected current year), three-character company type, and six-digit registration number.
- **LLPIN:** `^[A-Z]{3}-[0-9]{4}$`. LLPINs identify an LLP; state, year, listing, and company type are not encoded and are never inferred.
- **FCRN notice:** `^F[0-9]{5}$` is reported as a Foreign Company Registration Number notice, not a CIN or LLPIN.
- **Warnings:** `L` with `PTC`, `OPC`, or `ULT`; a `000000` CIN registration number; and an `OPC` year before 2013. Warnings do not invalidate an otherwise valid format.
- Leading zeroes are retained in identifiers and decoded registration values. Look-alike hints are slot-specific and never correct input.

The CIN field layout and code lists follow the values supplied for this task and covered by unit fixtures. Industry codes are checked for five-digit shape only; they are not checked against NIC tables. “Valid” confirms format only and is not evidence of MCA registration or existence.

## Code-list source caveats

The state/UT and company-type code lists are implementation inputs from the task specification, not independently certified against a current MCA publication in this repository. Historical and successor aliases are mapped to one current display name:

- `CG` / `CT` → Chhattisgarh
- `DD` / `DN` → Dadra and Nagar Haveli and Daman and Diu
- `OD` / `OR` → Odisha
- `TG` / `TS` → Telangana
- `UK` / `UR` / `UT` → Uttarakhand

These labels and aliases should be rechecked against primary MCA material before being treated as legal or registry guidance. The checker intentionally does not infer registration dates or entity facts from a code beyond the implemented format rules.

## OPC date caveat

One Person Companies were introduced under the Companies Act, 2013. An `OPC` CIN carrying a year before 2013 receives a verification warning; the identifier is not auto-corrected or rejected solely on that basis. The warning is a historical plausibility check, not an MCA lookup.

## Audit findings corrected

The implementation and UX audits found and fixed these concrete issues:

- Axe contrast findings were corrected by darkening the affected foreground color token(s), including the faint-text palette, and rerunning the scan. The contrast rule was not disabled.
- Desktop results-table column sizing was polished so status, identifier, and review details remain readable without sacrificing the narrow-screen card layout.
- Input normalization now strips list numbers/bullets and matching surrounding quotes, and separates same-line whitespace-delimited identifiers while keeping whitespace-grouped CIN segments together. Arbitrary short words are not routed as LLPIN attempts.
- Numbered-list prefixes are removed even when the identifier immediately follows the period (for example, `1.L17110MH1973PLC019786`). Long tokens with no digits are reported as unrecognised rather than malformed CINs, and CSV labels their Entity as `Unrecognised`.
- Look-alike hints now depend on the expected character slot and the actual faulty character. A missing LLPIN hyphen does not generate an unrelated `I/1` suggestion; no input is auto-corrected.
- An `OPC` CIN year before 2013 now produces a warning.
- CSV output now has a UTF-8 BOM and source `Line` number, maps the Entity column to `Company` or `LLP`, and uses original source lines for duplicate references.
- Mobile type sizes were raised for readability and iOS focus behavior; at 320 px the Check and Clear buttons stack with Check first, the hero top padding is tighter, and summary filters wrap.

These behaviors are covered by unit/component tests and browser-level Playwright checks, including an axe-core contrast/accessibility scan.
