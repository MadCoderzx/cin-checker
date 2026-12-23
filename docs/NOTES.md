# Verification notes

## Official reference basis

- The 21-character CIN field layout (listing code, 5-digit industry code, 2-letter state/ROC code, 4-digit year, 3-letter company type, and 6-digit registration number) and 8-character LLPIN format follow standard MCA registry conventions.
- **Caveat on code tables:** Direct automated retrieval of static state/ROC and company-type code tables from `mca.gov.in` returned `HTTP 403 Forbidden`. The state/UT and company-type lookup tables in `src/lib/codes.ts` come from secondary compliance references and AI-assisted compilation, cross-checked against real registered identifiers (such as `L17110MH1973PLC019786` and `U62013MH2023PTC411571`). Historical aliases are accepted so older records can still be read; an alias match is not a claim that the code is current for new registrations.
- The [Companies Act, 2013 on India Code](https://indiacode.nic.in), Section 2(62), defines a One Person Company as a company with only one person as a member. The checker treats an `OPC` code paired with a year before 2013 as a historical plausibility warning, not as a statutory invalidation.

## Implemented format rules

- **CIN:** exactly 21 characters: listing letter (`L` or `U`), five-digit industry code, two-character state/UT code, four-digit year (1850 through the injected current year), three-character company type, and six-digit registration number.
- **LLPIN:** 8 characters (7 alphanumeric characters plus 1 hyphen, e.g., `AAA-1234`), matching `^[A-Z]{3}-[0-9]{4}$`. LLPINs identify an LLP; state, year, listing status, and company type are not encoded and are never inferred.
- **FCRN notice:** `^F[0-9]{5}$` is reported as a Foreign Company Registration Number notice, not as a CIN or LLPIN.
- **Warnings:** `L` with `PTC`, `OPC`, or `ULT`; a `000000` CIN registration number; and an `OPC` year before 2013. Warnings do not invalidate an otherwise well-formed identifier.
- Leading zeroes are retained in identifiers and decoded registration values. Look-alike hints are limited to faulty character slots and never correct input.

Historical and successor state-code aliases currently map to one display name:

- `CG` / `CT` → Chhattisgarh
- `DD` / `DN` → Dadra and Nagar Haveli and Daman and Diu
- `OD` / `OR` → Odisha
- `TG` / `TS` → Telangana
- `UK` / `UR` / `UT` → Uttarakhand

Secondary references can simplify or omit legacy codes. These aliases are retained for format reading; use current MCA master data to confirm any specific entity or current registration.

## Audit findings corrected

- Axe contrast findings were fixed by correcting foreground/background color tokens, including faint text. The contrast rule was not disabled.
- Desktop results-table sizing was polished so the Type value and rightmost breakdown action fit cleanly while retaining the existing table/card layouts.
- Input tokenization now handles list numbers and bullets, matching quotes, parentheses/brackets, trailing periods, same-line whitespace-separated identifiers, Excel tabs, company-name cells, and `CIN:` / `LLPIN` labels without emitting surrounding words as junk rows.
- Broken identifier attempts before a later same-line identifier are retained as separate entries; pipe and slash are also accepted as separators. Valid identifiers extracted from surrounding words receive a non-invalidating double-check warning.
- Near-miss hyphenated LLPINs are classified as LLPIN attempts and get focused letter-count or digit-count errors. Mobile segment labels wrap rather than truncating “Registration number.”
- Short arbitrary words are not classified as LLPIN attempts; long digitless company-name text is unrecognised. The CSV entity label for unrecognised input is `Unrecognised`.
- An LLPIN with only its position-four hyphen missing, such as `AAA1234`, receives one focused missing-hyphen error instead of cascading length and digit errors.
- Look-alike hints identify only the actual faulty `O`/`0` or `I`/`1` character in the relevant slot. No input is auto-corrected.
- An `OPC` CIN year before 2013 receives a non-invalidating warning.
- CSV output includes a UTF-8 BOM and original `Line` column, maps the Entity column to `Company` or `LLP`, and references duplicate source lines rather than array indexes.
- Mobile typography is readable at 320 px, including a hidden character-only counter, inline browser-local status, stacked actions, wrapping filter pills, and a compact result summary. Desktop Type width and the breakdown action were also checked for horizontal overflow.

Unit, component, Playwright, and axe-core checks cover these behaviors. A format-valid result confirms shape only; it does not prove registration, existence, current status, or legal standing.
