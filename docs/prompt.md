# Task: CIN / LLPIN Checker

Build and deploy a client-side web page: a user pastes CINs/LLPINs, one per line, and gets each one decoded and validated. Take-home for FileSure (filesure.in); production quality. Audience: CAs, lawyers, business owners, first use without instructions. Design weighs as much as code.

## Stack
- Vite, React, TypeScript (strict), plain CSS with design tokens
- Vitest, React Testing Library, Playwright, axe
- ESLint, Prettier; GitHub Actions; Vercel
- No backend, network calls with user data, or analytics

## Structure
```
src/
  lib/        normalize.ts parseCin.ts parseLlpin.ts classify.ts codes.ts export.ts types.ts
  components/ InputPanel SummaryBar ResultsList ResultRow SegmentBreakdown EmptyState
  styles/     tokens.css global.css
  App.tsx main.tsx
tests/        unit/ component/ e2e/
.github/workflows/ci.yml
README.md NOTES.md
```
`lib/` is pure and UI-independent; the current year is injected.

## Input
- Split on newlines, commas, semicolons, tabs; ignore blank entries
- Trim, uppercase, remove internal spaces and zero-width characters, normalise Unicode dashes; keep original text and line number
- Flag duplicates (after normalisation), do not drop them
- Classify: contains a hyphen or has length ≤ 8 → LLPIN attempt; otherwise CIN attempt; unrecognisable → "Not a CIN or LLPIN"

## CIN: 21 characters
| Position | Field | Rule |
|---|---|---|
| 1 | Listing | `L` listed, `U` unlisted |
| 2–6 | Industry code | 5 digits; do not validate against NIC tables |
| 7–8 | State | known code |
| 9–12 | Year | 4 digits, 1850 ≤ year ≤ current |
| 13–15 | Company type | known code |
| 16–21 | Registration no. | 6 digits |

Company types:
- `PLC` Public limited
- `PTC` Private limited
- `OPC` One Person Company
- `GOI` Union government company
- `SGC` State government company
- `NPL` Not-for-profit (Section 8)
- `FTC` Subsidiary of a foreign company
- `FLC` Financial lease company (public)
- `GAP` General association, public
- `GAT` General association, private
- `ULL` Public, unlimited liability
- `ULT` Private, unlimited liability

State codes: `AN AP AR AS BR CH CG CT DD DL DN GA GJ HP HR JH JK KA KL LA LD MH ML MN MP MZ NL OD OR PB PY RJ SK TG TS TN TR UK UR UT UP WB`. Aliases map to one state name. Verify this list against MCA sources; record sources and uncertainties in `NOTES.md`.

## LLPIN
- `^[A-Z]{3}-[0-9]{4}$`
- Type: LLP. Listing: not applicable. State, year, public/private: "Not encoded in LLPIN". Never infer them.

## Errors and warnings
- Report **all** errors per entry, each with position, found value, expected value
- Wrong length: state actual vs 21 and do not decode shifted segments
- Cover: bad length, illegal character, bad listing letter, non-digit industry/registration field, unknown state, bad or future year, unknown type, missing or misplaced LLPIN hyphen
- Hint at likely `O`/`0` or `I`/`1` confusion; never auto-correct
- Warnings (entry stays valid): `L` with `PTC`/`OPC`/`ULT`; registration `000000`
- `FCRN`-like input (`F` + 5 digits): explain it identifies a foreign company and is not a CIN/LLPIN
- "Valid" means format only; state that existence is not verified against MCA records

## UI/UX
- Single page: heading, textarea, "Check" and "Clear", "Try an example", results
- Summary counts (total, valid, warnings, invalid, duplicates), usable as filters
- Each result: identifier, status (icon + text, not colour alone), entity, listing, state, year, type; expandable segment-by-segment breakdown with bad characters highlighted
- Invalid reasons visible without expanding
- Copy results; export CSV, escaping cells against formula injection
- Laptop: table. Phone (from 320 px): stacked cards, no horizontal page scroll
- States:
  - Empty: short format explanation and example
  - Blank submit: inline prompt, no error styling
  - All invalid: results with reasons
  - Very long list: virtualised or paginated; 5,000 entries stay responsive; above 10,000, refuse with a clear message
  - Very long line: truncate display, keep layout intact
  - Edited input: mark results as out of date
- WCAG 2.1 AA: labels, keyboard operation, visible focus, live-region summary

## Tests
- Unit: every error and warning, every type and state code, normalisation, duplicates, year boundaries, CSV escaping; `lib/` coverage ≥ 95%
- Fixtures: `L17110MH1973PLC019786` valid; `AAA-1234` valid; `L17110XX1973PLC019786` unknown state; `L17110MH2099PLC019786` future year; `AAA1234` missing hyphen
- Component: all UI states, filters, expansion
- E2E (desktop and 320 px mobile): paste → check → filter → export; 5,000-entry list; axe scan

## CI/CD (`ci.yml`)
- On PR and push to `main`: `npm ci` → lint → format check → typecheck → unit/component with coverage → build → Playwright
- Hosting via Vercel Git integration (auto-deploys main); keep ci.yml strictly for lint, typecheck, tests, and build with contents: read permissions

## Deliverables
- Repository and live URL
- `README.md`: setup, scripts, format reference, limitations
- `NOTES.md`: sources, assumptions, AI errors found and how they were verified

## Working order
`lib/` with tests → UI → states and responsiveness → CI/CD. Report anything unverified instead of guessing.

Start by confirming the plan and listing any unverified rules or questions, then wait for my go-ahead before creating files. Do not run any git init, git add, or git commit commands—I will handle all Git commits myself.