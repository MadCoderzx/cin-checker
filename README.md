# FileSure CIN / LLPIN Checker

A client-side checker for reading and validating the structure of Indian Company Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). Paste a list to see format status, decoded fields, errors, warnings, and an expandable CIN segment breakdown.

**Format validation only:** the checker does not query MCA records and cannot confirm that a company or LLP exists. Pasted identifiers stay in the browser; the app has no backend, analytics, or identifier upload.

## Features

- Accepts newline-, comma-, semicolon-, tab-, pipe-, slash-, and same-line whitespace-separated entries; extracts identifiers from labels and company-name cells, and strips list markers, wrapping punctuation, and quotes.
- Preserves original input, leading zeroes, source line numbers, and duplicates.
- Classifies CINs, LLPINs, FCRN-like notices, and unrecognized values.
- Shows all format errors and non-invalidating warnings, with slot-specific `O`/`0` and `I`/`1` hints but no auto-correction.
- Provides summary filters, expandable six-part CIN breakdowns, copy, and Excel-friendly CSV export.
- Uses a desktop results table and stacked mobile cards; paginates large lists and refuses more than 10,000 entries.

## Setup and commands

Requires Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Checks:

```sh
npm run lint
npm run format:check
npm run typecheck
npm test
npm run test:coverage
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright runs against the production build, so run `npm run build` before `npm run test:e2e`. CI performs these checks in order and runs Chromium E2E coverage at desktop and 320 px mobile sizes.

## Format reference

### CIN

A CIN has 21 characters. The checker does not validate industry codes against NIC tables.

| Positions | Field               | Format                                     |
| --------- | ------------------- | ------------------------------------------ |
| 1         | Listing             | `L` (listed) or `U` (unlisted)             |
| 2–6       | Industry code       | Five digits                                |
| 7–8       | State/UT            | Recognized two-character code              |
| 9–12      | Year                | Four digits, 1850 through the current year |
| 13–15     | Company type        | Recognized three-character code            |
| 16–21     | Registration number | Six digits                                 |

Company-type codes: `PLC` Public limited; `PTC` Private limited; `OPC` One Person Company; `GOI` Union government company; `SGC` State government company; `NPL` Not-for-profit (Section 8); `FTC` Subsidiary of a foreign company; `FLC` Financial lease company (public); `GAP` General association, public; `GAT` General association, private; `ULL` Public, unlimited liability; `ULT` Private, unlimited liability.

State/UT codes: `AN AP AR AS BR CH CG CT DD DL DN GA GJ HP HR JH JK KA KL LA LD MH ML MN MP MZ NL OD OR PB PY RJ SK TG TS TN TR UK UR UT UP WB`. Historical aliases map to a shared current display name; see [docs/NOTES.md](./docs/NOTES.md) for source notes.

### LLPIN

The expected format is `^[A-Z]{3}-[0-9]{4}$`, for example `AAA-0001`. The identifier encodes an LLP, not a state, year, listing status, or public/private company type; the checker does not infer those fields.

### Warnings and limitations

- `L` with `PTC`, `OPC`, or `ULT`, and a CIN registration number of `000000`, are flagged for verification.
- An `OPC` year before 2013 is flagged as a plausibility warning, informed by the Companies Act, 2013 definition of a One Person Company (Section 2(62)).
- An input matching `F` followed by five digits (for example `F01234`) gets a notice that it identifies a foreign company and is not a CIN/LLPIN.
- CIN field and code conventions are interpreted as MCA registry-format data; this tool does not query the current MCA company master data. See [docs/NOTES.md](./docs/NOTES.md) for source references and alias caveats.
- A format-valid result is not a registry search, legal opinion, proof of incorporation, or confirmation that an identifier is active.

Official references: [MCA Company Master Data](https://www.mca.gov.in/content/mca/global/en/data-and-reports/company-master-data.html) and the [Companies Act, 2013 on India Code](https://www.indiacode.nic.in/handle/123456789/2114?view_type=browse).

## Project links & documentation

- **Live deployment:** https://cin-checker-ecru.vercel.app/
- **Research, assumptions & audit log:** [docs/NOTES.md](./docs/NOTES.md)
- **AI chat transcripts:** [ai-chats/](./ai-chats/)

