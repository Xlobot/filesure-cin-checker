# FileSure CIN & LLPIN Checker — Complete Next-Agent Prompt Playbook

.
> **Note for reviewers:** These are reusable agent handoff prompts, **not** the raw chat transcript. The real, unedited AI conversation for this submission is stored separately in [`../ai-chats/01-antigravity-session.md`](../ai-chats/01-antigravity-session.md).

## Contents

1. [01 — Research MCA Rules & Design Architecture](#01--research-mca-rules--design-architecture)
2. [02 — Implement Parser, Exports & Unit Tests](#02--implement-parser-exports--unit-tests)
3. [03 — Design & Unslop One Cohesive Landing Page](#03--design--unslop-one-cohesive-landing-page)
4. [04 — Adversarial Bug Hunt & Hardening](#04--adversarial-bug-hunt--hardening)
5. [05 — Security Controls & Optional Live API Proxy](#05--security-controls--optional-live-api-proxy)
6. [06 — Visual QA & Free-Host Deployment](#06--visual-qa--free-host-deployment)

---

## 01 — Research MCA Rules & Design Architecture

**Turn 1 — Domain Research**
```text
We are building a bulk CIN & LLPIN checker meant to feel native on filesure.in for CAs, lawyers, and business owners.

Before writing any code, research and verify the official MCA formats:
1. CIN (21 continuous chars): listing status (L/U), 5-digit NIC code, 2-letter state/ROC code, 4-digit year, 3-letter company type code, 6-digit serial.
2. All 12 official company class codes: PTC, PLC, OPC, GOI, SGC, NPL, FTC, FLC, GAP, GAT, ULL, ULT.
3. Legacy vs. current state codes (OR/OD, TG/TS, UR/UT, DD, DN) and common mistakes (e.g. CG instead of CT for Chhattisgarh, NFP instead of NPL).
4. NIC-2004 vs NIC-2008 shifts (e.g. 17 = Textiles vs Paper, 70 = Real estate vs Head offices, 85 = Health vs Education).
5. LLPIN format: 3 letters + hyphen + 4 digits (8 chars total including hyphen, 7 alphanumeric; do NOT restrict prefix to AA*). Also note FCRN/FLLPIN (F + 5 digits).
6. Legal cross-field edge cases: L + OPC, OPC before 2014, L + PTC (listed debt/NCDs), CT/JH/UT before 2000.

Flag any conflicting or suspicious web summaries instead of trusting them blindly.
```

**Turn 2 — Architecture Proposal**
```text
Propose a minimal, zero-backend architecture using React + TypeScript + Vite + Tailwind CSS:
- src/data/mcaCodes.ts — single source of truth for states, company types, and NIC-2004/2008 divisions
- src/lib/types.ts — shared strict TypeScript interfaces
- src/lib/identifierParser.ts — pure, zero-DOM validation & decoding engine (testable in Node)
- src/lib/exportUtils.ts — RFC-4180 CSV & TSV helpers
- src/components/ — focused, single-responsibility UI components
- base: './' in vite.config.ts so the static dist/ works on GitHub Pages, Vercel, and Netlify

Constraint: Do NOT add a database or sign-in wall — the live link must open immediately for anyone.
```

---

## 02 — Implement Parser, Exports & Unit Tests

**Turn 1 — Core Parser & Reference Tables**
```text
Implement src/data/mcaCodes.ts, src/lib/types.ts, src/lib/identifierParser.ts, and src/lib/exportUtils.ts.

Requirements for parseIdentifiers(rawText, { referenceYear }):
- Never hardcode the current year; default to new Date().getFullYear().
- Normalize BOM, zero-width chars, non-breaking spaces, Unicode dashes, outer CSV quotes/trailing delimiters (without breaking quoted multi-column rows like "A","B"), and lowercase.
- Skip blank, whitespace-only, delimiter-only ("," / ";"), and empty-quote ("") lines cleanly.
- Report exact 1-based field positions and reasons for every invalid CIN/LLPIN.
- Offer deterministic suggestedFix ONLY when applying it yields a non-invalid identifier (never guess ambiguous codes like DH -> DN vs DD).
- Separate hard errors from warnings (review) and informational notes (legacy state codes, pre-formation state years, LLPIN scope).
- Distinguish ASCII control chars (0x00–0x1F except tab) from non-ASCII homoglyphs (e.g. Cyrillic А).
- Recognize GSTIN (15 chars), PAN (10 chars), FCRN/FLLPIN (F + 5 digits), and comma/semicolon/space-separated multi-IDs on one line.
- Track duplicates by normalized value while preserving original 1-based line numbers.
- Use Object.prototype.hasOwnProperty lookups and cap parsing at 25,000 lines / 2M chars.
- Protect both CSV and TSV exports against spreadsheet formula injection (leading =, +, -, @ including after whitespace) and keep TSV strictly 8 columns.
```

**Turn 2 — Automated Test Suite**
```text
Write Vitest tests in src/lib/__tests__/identifierParser.test.ts covering:
- Empty/blank/quote-only/delimiter-only lines
- All 12 valid company types & NIC-2004 vs NIC-2008 shifts (17110 for 1973, 70101 for 2005 vs 2020)
- Legacy state codes (OR, TG, UR) and real pre-2000 CT company (L27106CT1999PLC013756)
- Common mistakes (CG -> CT, NFP -> NPL, missing hyphen AAA1234, wrong separator AAA_0000)
- Length-21 CIN with internal space (must NOT misalign segments)
- Cross-field warnings (L + OPC, pre-2014 OPC)
- GSTIN, PAN, FCRN/FLLPIN, homoglyphs, control chars, CRLF & CR-only line endings
- Multi-ID single-line detection (comma, semicolon, quoted, space-separated)
- Duplicates, CSV/TSV formula-injection guards, 25k-line cap, and 5,000-line performance benchmark (<1s)

Run `npx tsc --noEmit` and `npx vitest run --reporter=verbose`. Report exact output.
```

---

## 03 — Design & Unslop One Cohesive Landing Page

**Turn 1 — Editorial Design Direction**
```text
Design this as a single, calm, authoritative landing page that could ship on filesure.in tomorrow — for CAs, lawyers, and business owners.

Avoid generic AI SaaS clichés:
- NO Sparkles/Wand icons
- NO sticky blurred navbar with floating green "100% private" pills
- NO nested rounded-2xl shadowed card soup on gray #F6F7F9
- NO rainbow pastel pill badges everywhere
- NO duplicated format diagrams between empty state and reference guide

Use instead:
- Typography: IBM Plex Sans + IBM Plex Mono (tabular numerals)
- Palette: pure white hero/workspace band, warm paper #F6F5F1 reference band, ink #141413, hairlines #E4E3DC, single institutional navy accent #0B3D91
- Status: crisp dot + word (emerald Valid, amber Review, crimson Invalid); reserve color strictly for errors and warnings
- Header: FileSure wordmark + "Format reference" + "filesure.in ↗"
```

**Turn 2 — Interactive UX & Responsive Layout**
```text
Build:
1. InputPanel: textarea (no native resize handle), Paste, drag-drop .txt/.csv upload (reject binary/null bytes, 5 MB limit), Clear, quiet inline sample links (Mixed batch, Edge cases, Listed companies, 500 rows), and one Check identifiers CTA (full-width on mobile, legible disabled contrast).
2. EmptyState: single top-ruled specimen breakdown of L17110MH1973PLC019786 and AAA-1234.
3. SummaryBar: clickable underline-activated KPI counts with proper singular/plural labels (1 Company, 1 LLP, 1 Duplicate) and no orphan "|" divider when listing counts are 0.
4. ResultsView: clean hairline ledger table on desktop (hidden md:block) and stacked hairline rows on mobile (md:hidden). Show (+N more) on multi-error collapsed previews. Support search, sort (null-safe state ordering), pagination (50/page, instant scroll-to-top on Next/Prev), Copy TSV, Export CSV, and expandable row details with one-click "Use suggested fix".
5. FormatGuide: asymmetric 2-column #F6F5F1 reference band with segment table (stacked rows on mobile — zero clipping at 390px), 2-column hairline directory of all 12 company codes, and 4 concise MCA nuance notes.
6. ErrorBoundary: top-level crash guard with reload button.
```

---

## 04 — Adversarial Bug Hunt & Hardening

**Turn 1 — Multi-Pass Audit**
```text
Do a real adversarial bug hunt across parser, exports, data tables, and React state. Do not rubber-stamp.
Write a temporary Vitest probe (delete it after) that tests:
- 10,000 mutated/random inputs (CIN/LLPIN mutations, emojis, RTL marks, control chars, Cyrillic homoglyphs, Unicode dashes, quotes, delimiters, ReDoS whitespace strings)
- Invariant: every 'valid'/'warning' output MUST strictly match CIN/LLPIN/FCRN regex
- Invariant: every suggestedFix MUST re-parse as non-invalid
- Invariant: every TSV row MUST have exactly 8 columns and neutralize formulas
- Data table invariants: no key mismatches, no overlap between valid and COMMON_WRONG maps, every suggested code exists in the valid map
- React state: stale filters when switching presets, pagination reset when fixing a row on page 2+, expandedIds drift when inserting a blank line above, text-selection drag accidentally toggling a row, dragLeave flicker over child elements, unhandled clipboard rejections, synchronous URL.revokeObjectURL on mobile Safari.
```

**Turn 2 — Fix & Verify**
```text
Fix every confirmed bug cleanly with minimal diffs. Add permanent regression tests for every logic/export/security fix, delete the temporary probe file, and run:
npx tsc --noEmit && npx vitest run --reporter=verbose && npm run build
Report every bug found with file:line and exact before/after test output. Never claim a fix without running the check after the edit.
```

---

## 05 — Security Controls & Optional Live API Proxy

**Turn 1 — Browser & Deployment Security**
```text
Add pragmatic, zero-theater security controls suitable for a static compliance tool handling confidential client lists:
- Inject a production-only Content-Security-Policy <meta> tag via Vite's transformIndexHtml (keeps HMR working in npm run dev while enforcing CSP even on GitHub Pages):
  default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'
- Add <meta name="referrer" content="no-referrer" /> in index.html
- Add full HTTP headers in vercel.json and netlify.toml (CSP with frame-ancestors 'none', X-Frame-Options: DENY, X-Content-Type-Options: nosniff, Referrer-Policy: no-referrer, Cross-Origin-Opener-Policy: same-origin, Permissions-Policy disabling camera/mic/geo/payment/usb)
- Ensure NO login wall or fake client-side password gate is added.
```

**Turn 2 — Optional Live FileSure API Proxy (Zero Exposed Keys)**
```text
Add an optional Vercel serverless function api/company.ts that proxies GET https://api.filesure.in/v1/companies/{cin} using process.env.FILESURE_API_KEY:
- Strict CIN allowlist regex before upstream fetch (prevents path traversal / SSRF)
- AbortSignal.timeout(8000)
- Edge cache header (s-maxage=3600, stale-while-revalidate=86400)
- If FILESURE_API_KEY is unset, return HTTP 200 { configured: false } (never crash with 500)
- Defensive field normalization (never blindly trust upstream JSON shapes)
- Add .env.example documenting FILESURE_API_KEY (ensure .env* stays gitignored)
- Wire src/lib/liveLookup.ts into valid/review expanded CIN rows with a "Fetch live MCA record" button plus direct FileSure / MCA Portal links. Gracefully detect HTML 404 on static hosts (GitHub Pages / vite preview).
- Add mocked unit tests in src/lib/__tests__/liveLookup.test.ts and strict type-check api/company.ts.
```

---

## 06 — Visual QA & Free-Host Deployment

**Turn 1 — Desktop & Mobile Browser QA**
```text
Start the built production bundle via `npx vite preview --port 4173 --strictPort --host 127.0.0.1` and verify in a real browser:
1. Desktop (~1280×800): empty state, zero JS console errors, zero CSP violations, zero DevTools form-field [issue] warnings, fonts load HTTP 200.
2. Load "Mixed batch": verify KPI counts, auto-expanded invalid row, click "Use suggested fix" and verify state updates live.
3. Load "Edge cases": verify Review warnings, legacy state badges, duplicate label ("1 Duplicate" singular), GSTIN/PAN/F01234 hints, and clickable KPI filters.
4. Load "Mixed batch", filter "CG", then click "500 rows": verify stale filter resets cleanly and pagination "Next" lands directly at row 51.
5. Single LLPIN ("AAB-1234"): verify no orphan "|" divider in summary strip.
6. Multi-ID single line ("L17110MH1973PLC019786, U74999MH2020OPC123456, AAB-1234"): verify targeted hint appears.
7. Mobile (390×844): verify full-width CTA, clean stacked ledger rows, AnatomyStrip wrapping, and stacked #format-reference with zero right-edge clipping.
```

**Turn 2 — Repo & Deployment Checklist**
```text
Prepare the repository for deployment:
- Verify .gitignore excludes node_modules/, dist/, .env* (except .env.example)
- Provide pre-configured vercel.json, netlify.toml, and .github/workflows/deploy.yml (runs npm ci -> npm test -> npm run build -> deploy)
- Run git init -b main, verify git status shows zero secrets or junk, and create a clean commit.
- Before submitting: push to a public GitHub repo, include unedited chat exports in ai-chats/, deploy (Vercel recommended for /api/company), and confirm the live URL opens in an incognito window with zero sign-in.
```
