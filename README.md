# FileSure — Bulk CIN & LLPIN Checker

A fast, zero-upload web app for validating and decoding Indian **Corporate Identity Numbers (CIN)** and **LLP Identification Numbers (LLPIN)** in bulk. Built for CAs, lawyers, and business owners.

> **Important scope note:** This tool performs **local structural & rule-based format validation** against Ministry of Corporate Affairs (MCA) CIN and LLPIN specifications. It runs 100% in the browser — nothing is uploaded — and does **not** perform live lookups of company names, directors, or active/struck-off status on MCA.

## Features

- **Bulk paste or upload** — paste one identifier per line, or drag-and-drop a `.txt` / `.csv` file (up to 5 MB).
- **Exact character-level diagnostics** — shows *which* segment and *which* character positions failed, why they failed, and offers a one-click **Apply fix** when unambiguous (for example, `CG` → `CT`, missing hyphen `AAA1234` → `AAA-1234`, or spaces inside a CIN).
- **Full decoding** — entity type (`Company` / `LLP` / `Foreign ID`), listing status (`Listed` / `Unlisted`), state & ROC office, incorporation year, company class (all 12 official MCA codes), serial number, and broad NIC industry division.
- **Real-world MCA nuances handled**:
  - **Legacy state codes** retained on permanent CINs: `OR` (Odisha → `OD`), `TG` (Telangana → `TS`), `UR` (Uttarakhand → `UT`), `DD`, and `DN`.
  - **Common mistake detection**: `CG` flagged as invalid with suggestion `CT` (Chhattisgarh); `NFP`/`NPO` → `NPL`; `PVT` → `PTC`; `PUB` → `PLC`; `LLP` inside a CIN → LLPIN guidance.
  - **Era-aware NIC mapping**: distinguishes **NIC-2004** (pre-2009 incorporations, e.g. `17110` = *Manufacture of textiles* for Reliance `L17110MH1973PLC019786`) from **NIC-2008** (`17` = *Paper & paper products*).
  - **Cross-field legal warnings** (review instead of false rejection): `L` + `OPC`, `OPC` incorporated before `2014`, `L` + `PTC` (possible listed debt/NCDs), and pre-formation years for states carved out in `2000` / `2014` (e.g. Godawari Power `L27106CT1999PLC013756`).
  - **LLPIN nuance**: validates `[A-Z]{3}-[0-9]{4}` (does *not* restrict prefixes to `AA*`, since modern LLPs are well past `AAZ`), rejects `0000`, and notes that LLPINs do not encode state, year, or listing status.
  - **Input hygiene**: strips BOM, zero-width characters, non-breaking spaces, Excel/CSV quotes and trailing commas, converts Unicode dashes to ASCII `-`, normalizes lowercase, skips blank lines, and tracks duplicates by normalized value.
  - **Recognizes related IDs**: identifies `FCRN` / `FLLPIN` (`F` + 5 digits), 15-char `GSTIN`, and 10-char `PAN` with clear messages.
- **Interactive workflow**: clickable KPI filter cards, search, sort, expandable color-coded anatomy breakdown, pagination for huge lists (500+ / 5,000+ lines stay fast), **Copy for Excel (TSV)**, and **formula-injection-safe CSV export**.
- **Responsive design**: full structured table on laptops/desktops and clean stacked cards on phones.

## Architecture

```mermaid
flowchart LR
  UI["InputPanel.tsx<br/>Paste / Drop / Presets"] --> App["App.tsx<br/>State & Filter Guard"]
  Data["mcaCodes.ts<br/>States, 12 Types, NIC-04/08"] --> Parser["identifierParser.ts<br/>Pure Zero-DOM Engine"]
  App --> Parser
  Parser --> Summary["SummaryBar.tsx<br/>Filterable Metrics"]
  Parser --> Results["ResultsView.tsx<br/>Ledger / Mobile Cards"]
  Results --> Export["exportUtils.ts<br/>Formula-Safe CSV & TSV"]
```

```text
src/
├── data/
│   ├── mcaCodes.ts           # Single source of truth: state/ROC codes, 12 company types, NIC-2004 & NIC-2008 divisions
│   └── sampleDatasets.ts     # Curated presets & 500-row stress test generator
├── lib/
│   ├── types.ts              # Shared TypeScript interfaces for parsed items, segments, issues, summary
│   ├── identifierParser.ts   # Pure, zero-DOM validation & decoding engine (easy to test or move to a Web Worker)
│   ├── exportUtils.ts        # RFC-4180 CSV export & TSV clipboard helper (formula-injection safe)
│   └── __tests__/
│       └── identifierParser.test.ts  # 24 Vitest tests: valid codes, edge cases, DoS cap & 5k-row perf
└── components/
    ├── ErrorBoundary.tsx     # Top-level crash guard with clean reload recovery
    ├── Header.tsx            # Minimal FileSure navigation
    ├── InputPanel.tsx        # Multi-line textarea, clipboard paste, drag-drop upload, presets
    ├── SummaryBar.tsx        # Underline-activated KPI filter strip + parse timing
    ├── EmptyState.tsx        # Top-ruled specimen breakdown of CIN & LLPIN for first-time visitors
    ├── AnatomyStrip.tsx      # Shared segment ruler highlighting errors & warnings
    ├── ResultsView.tsx       # Responsive ledger (desktop) / stacked rows (mobile), search, sort, pagination
    ├── FormatGuide.tsx       # Format reference table, 12 class codes & MCA edge-case notes
    └── Footer.tsx            # Format-only scope disclaimer & links to MCA / FileSure
```

## Key Decisions & Trade-offs

- **No sign-in required:** Opens immediately for anyone, with zero accounts or login gates.
- **100% browser-side validation (with optional live API proxy):** Format validation runs completely locally so pasted client lists never leave the browser by default. An optional serverless proxy (`api/company.ts`) connects to FileSure's official `GET /v1/companies/{cin}` API when `FILESURE_API_KEY` is configured on Vercel.
- **Format check vs. live MCA lookup:** Clearly disclosed in the UI and footer that this verifies structure only — it does not fabricate company names, directors, or active/struck-off status.
- **Warnings vs. hard errors:** Real registry data contains edge cases (legacy `OR`/`TG`/`UR`/`DD`/`DN`, `L`+`PTC` for listed debt/NCDs, `CT` in 1999). Unusual combinations emit `Review` / `Info` notes instead of false rejections.
- **Deterministic auto-fixes only:** Ambiguous errors (like `DH`, which could be `DN` or `DD`) explain both options without guessing an auto-fix.

## Validation Rules at a Glance

### CIN (21 characters, continuous)
| Positions | Length | Rule |
|---|---|---|
| `1` | 1 letter | `L` (Listed) or `U` (Unlisted) |
| `2–6` | 5 digits | NIC economic activity code |
| `7–8` | 2 letters | MCA state / ROC code (including legacy `OR`, `TG`, `UR`, `DD`, `DN`) |
| `9–12` | 4 digits | Year of incorporation (`1850` to current year) |
| `13–15` | 3 letters | Company class: `PTC`, `PLC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `FLC`, `GAP`, `GAT`, `ULL`, `ULT` |
| `16–21` | 6 digits | ROC registration serial (`000001`–`999999`) |

### LLPIN (8 characters including hyphen)
- Format: `[A-Z]{3}-[0-9]{4}` (3 uppercase letters, single hyphen, 4 digits, serial `0001`–`9999`).
- Does not embed state, year, listing status, or industry.

## Security & Privacy

- **Zero third-party data exfiltration** — production builds enforce `connect-src 'self'` via Content Security Policy, so browser requests can only target the same-origin `/api/company` proxy when live lookup is enabled (never third-party trackers or exposed API keys).
- **XSS & clickjacking protection** — strict CSP (`script-src 'self'`, `object-src 'none'`, `form-action 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`, and a locked-down `Permissions-Policy` in both `vercel.json` and `netlify.toml`. GitHub Pages also gets the CSP `<meta>` tag injected automatically at build time.
- **Spreadsheet formula-injection protection** — both CSV exports and TSV clipboard copies neutralize leading `=`, `+`, `-`, `@` (including after leading whitespace) and strip/flatten control characters (`\t`, `\r`, `\n`, `\v`, `\f`) to keep columns aligned.
- **Upload & DoS guards** — rejects non-text/binary uploads (null-byte check, 5 MB file limit) and caps parsing at `25,000` lines / `2M` chars so massive pastes cannot freeze the tab.
- **Safe lookups & error handling** — own-property dictionary lookups (`Object.prototype.hasOwnProperty`) and a top-level React `ErrorBoundary`.

## Local Development

```bash
npm install
npm run dev      # Start dev server
npm test         # Run Vitest unit tests
npm run build    # Type-check & build production bundle to dist/
npm run preview  # Preview production build locally
```

## Deployment

`vite.config.ts` uses `base: './'`, so the static `dist/` build works on **any** free host with zero extra path tweaking:

- **Vercel** *(recommended for live lookup)*: Import the GitHub repo — `vercel.json` is pre-configured, and `api/company.ts` deploys automatically as `/api/company`. To enable real FileSure master data, set `FILESURE_API_KEY` in Vercel Project Settings → Environment Variables (free `fsk_test_...` sandbox keys work with no credit card; see `.env.example`).
- **Netlify**: Connect the GitHub repo — `netlify.toml` is pre-configured (static format-checking mode).
- **GitHub Pages**: Push to `main` and enable **Settings → Pages → Source: GitHub Actions** — `.github/workflows/deploy.yml` runs tests, builds, and deploys automatically (static format-checking mode).
