# Verification notes

## Official reference basis

- The Ministry of Corporate Affairs (MCA) provides the official [Company Master Data](https://www.mca.gov.in/content/mca/global/en/data-and-reports/company-master-data.html) service. CIN parsing follows the registry's 21-character field convention: listing code, industry code, state/UT code, incorporation year, company classification, and registration number.
- MCA registry conventions are used for LLPIN structure and company/state code recognition. Historical aliases are accepted so older records can still be read; an alias match is not a claim that the code is current for new registrations.
- The [Companies Act, 2013 on India Code](https://www.indiacode.nic.in/handle/123456789/2114?view_type=browse), Section 2(62), defines a One Person Company as a company with only one person as a member. The checker treats an `OPC` code paired with a year before 2013 as a historical plausibility warning, not as a statutory invalidation.

The checker is an offline format reader, not an MCA lookup. Industry codes are checked for five-digit shape only; they are not checked against NIC tables. Company/state code recognition and historical aliases should be compared with current MCA records when making registry decisions. Display labels describe the parsed format and are not legal classifications of a company.

## Implemented format rules

- **CIN:** exactly 21 characters: listing letter (`L` or `U`), five-digit industry code, two-character state/UT code, four-digit year (1850 through the injected current year), three-character company type, and six-digit registration number.
- **LLPIN:** `^[A-Z]{3}-[0-9]{4}$`. LLPINs identify an LLP; state, year, listing status, and company type are not encoded and are never inferred.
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
- Short arbitrary words are not classified as LLPIN attempts; long digitless company-name text is unrecognised. The CSV entity label for unrecognised input is `Unrecognised`.
- An LLPIN with only its position-four hyphen missing, such as `AAA1234`, receives one focused missing-hyphen error instead of cascading length and digit errors.
- Look-alike hints identify only the actual faulty `O`/`0` or `I`/`1` character in the relevant slot. No input is auto-corrected.
- An `OPC` CIN year before 2013 receives a non-invalidating warning.
- CSV output includes a UTF-8 BOM and original `Line` column, maps the Entity column to `Company` or `LLP`, and references duplicate source lines rather than array indexes.
- Mobile typography is readable at 320 px, including a hidden character-only counter, inline browser-local status, stacked actions, wrapping filter pills, and a compact result summary. Desktop Type width and the breakdown action were also checked for horizontal overflow.

Unit, component, Playwright, and axe-core checks cover these behaviors. A format-valid result confirms shape only; it does not prove registration, existence, current status, or legal standing.
