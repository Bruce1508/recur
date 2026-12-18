# Technical Research

**Research date:** 2026-11-10 (all versions, star counts and dates below are as of this day)

## 0. Method and limits

How each kind of fact was checked:

- **Repositories:** shallow-cloned and read directly (licence file, source, tests, last commit date). Star counts were read from the public repository pages, because the GitHub API was rate-limited from the research machine.
- **Packages:** `npm view <pkg>` against the public npm registry for version, licence, engines, peer dependencies and publish date.
- **Behaviour:** a throwaway spike ran `pdfjs-dist` and `papaparse` locally (§4, §8).
- **Docs:** official pages for Cloudflare Pages, PyMuPDF, Node.js and Claude Code.

Not done, and stated where relevant:

- No real bank statement was available, so nothing here proves behaviour on real Canadian statements.
- Closed-source web tools could not be tested.
- GitHub-wide code search was unavailable, so small or new repositories may have been missed.
- Market facts in §1 are carried over from the earlier gap analysis and were not re-checked today.

## 1. Problem context (carried over, not re-verified today)

From the November 2026 gap analysis: Rocket Money states it is available only to US users with US banks; Canadian subscription detectors rely on bank connections and are mostly paid or freemium; PDF-to-CSV statement converters are mostly paid SaaS that upload files. Re-verify each claim before using it in the README or any public post.

## 2. Existing open-source projects

| Project                                                                                    | Stack                                             | Licence         | Stars  | Last commit                         | Canadian banks                                                                                   | Client-side?                                       | Finds subscriptions?                                |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------- | --------------- | ------ | ----------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------- | --------------------------------------------------- |
| [benjamin-awd/monopoly](https://github.com/benjamin-awd/monopoly) (`monopoly-core` 0.23.6) | Python, PyMuPDF, poppler `pdftotext`              | AGPL-3.0        | 437    | 2026-11-02                          | RBC, TD, Scotiabank, BMO, CIBC (credit and debit); Canadian Tire and Capital One Canada (credit) | No                                                 | No                                                  |
| [benjamin-awd/StatementSensei](https://github.com/benjamin-awd/StatementSensei) (0.10.11)  | Streamlit UI over monopoly; Tauri desktop wrapper | AGPL-3.0        | 202    | 2026-11-03                          | Same as monopoly                                                                                 | No (server-hosted Streamlit, or a desktop install) | No                                                  |
| [jeremysquires/bankstate](https://github.com/jeremysquires/bankstate) (0.3.0)              | Python, pypdf, PyMuPDF                            | MIT             | 6      | 2026-11-09                          | BMO and RBC (account and card)                                                                   | No                                                 | No                                                  |
| [Bizzaro/Teller](https://github.com/Bizzaro/Teller)                                        | Python → SQLite/CSV                               | None detected   | 69     | Oct 2023 (per GitHub topic listing) | Credit cards: BMO, TD, RBC, Manulife, Amex                                                       | No                                                 | No                                                  |
| [mwallis45/Bank-PDF-To-CSV](https://github.com/mwallis45/Bank-PDF-To-CSV)                  | Pyodide 0.25.0 + pypdf in the browser             | No licence file | 0      | 2026-10-29                          | **None** (Monzo, Lloyds, Barclays)                                                               | Yes                                                | No                                                  |
| [ardalann/statement2csv](https://github.com/ardalann/statement2csv)                        | Create React App, `pdfjs-dist` ^2.1               | GPL-3.0         | 33     | 2020-09-14                          | None found in source                                                                             | Yes                                                | No                                                  |
| [actualbudget/actual](https://github.com/actualbudget/actual)                              | TypeScript budgeting app                          | MIT             | 30,132 | Active                              | n/a (no PDF statement import examined)                                                           | Local-first app                                    | Detects recurring "schedules" from its own database |
| [ellite/Wallos](https://github.com/ellite/Wallos)                                          | Self-hosted subscription tracker                  | GPL-3.0         | 8,820  | Not checked                         | n/a                                                                                              | No (self-hosted server)                            | Manual entry (per the earlier analysis)             |

### 2.1 monopoly and StatementSensei — the closest prior art

- **What it is:** a per-bank configuration (regular expressions over text extracted with poppler's layout mode) plus a "safety check" that validates totals.
- **Advantages:** mature, actively released, covers all five big Canadian banks on paper, good contributor workflow.
- **Disadvantages for this project:**
  - Python with native dependencies (`pdftotext` needs poppler headers). StatementSensei's own README says the Windows offline build does not currently work because of upstream `pdftotext` build issues, and that macOS shows an "app is damaged" warning because binaries are unsigned.
  - The hosted version is a Streamlit app, so the PDF is processed on a server.
  - **No fixtures are committed for any Canadian bank.** `tests/integration/banks/` has directories for amex, bank_of_america, chase, citibank, dbs, hsbc, maybank, ocbc, standard_chartered, trust, uob, zkb and capital_one_us, and nothing for rbc, td_canada_trust, bmo, cibc or scotiabank. Canadian support cannot be regression-tested from the repository, and there are no sample inputs to borrow.
  - The TD configuration disables the safety check, with a source comment that totals are per page rather than overall.
- **Integration difficulty:** high. Running it in the browser would mean Pyodide plus a custom-built PyMuPDF wheel plus a poppler binding that has no known Pyodide build. PyMuPDF's own docs call its Pyodide build experimental and note that `micropip.install()` does not work for it ([docs](https://pymupdf.readthedocs.io/en/latest/pyodide.html)).
- **Maintenance and security:** well maintained. AGPL-3.0 means any copied code makes this project AGPL.
- **Verdict: reuse ideas, not code.** Three ideas are worth adopting: (1) a totals/balance safety check, (2) redacted _text_ fixtures instead of real PDFs, with dates and amounts preserved so the check still passes, (3) identifying the bank from PDF metadata plus text markers. Facts learned about formats (per-page totals at TD, dates printed once per day, multi-line descriptions, credit-card text that sometimes extracts without spaces) are leads to confirm against real statements. See ADR-006.

### 2.2 bankstate

- **Advantages:** MIT, active, written by someone handling BMO and RBC statements for years.
- **Disadvantages:** Python scripts with a per-format command-line switch; no browser path.
- **Verdict: reference only.** MIT permits adapting logic with attribution if a BMO or RBC detail is needed.

### 2.3 Teller

- **Verdict: reference only, do not copy.** No licence was detected, which means all rights reserved. Its README makes one point worth designing around: banks change statement formats slightly between statements, so regex-only parsing is never fully reliable. That supports the reconciliation gate.

### 2.4 Bank-PDF-To-CSV and statement2csv — client-side prior art

- **Bank-PDF-To-CSV** proves the "runs in your browser" pitch is feasible via Pyodide, but supports only three UK banks and has no licence file. **Verdict: not reusable.**
- **statement2csv** is the same idea in JavaScript, abandoned since 2020 on a six-year-old `pdfjs-dist` major. **Verdict: not reusable.**
- Neither covers Canada, which answers part of the open question from the earlier gap analysis. _Digital ToolPad_ is closed-source and remains untested; it is an M0 task for Bruce.

### 2.5 Actual Budget — recurring detection prior art

Source read: `packages/loot-core/src/server/schedules/find-schedules.ts` (391 lines, MIT).

- **How it works:** generates candidate recurrence patterns (weekly, every two weeks, monthly, last day of month, and a few others), looks for transactions within ±2 days of each expected date, requires the same payee, and accepts amounts within 7.5% of each other (`getApproxNumberThreshold`). It works from three expected occurrences.
- **Disadvantages:** tightly coupled to Actual's database query layer and its recurrence-rule library; requires an exact payee match, which Actual gets from user-curated payees. Raw statement descriptions are much noisier.
- **Integration difficulty:** high to lift as code; low to borrow the approach.
- **Verdict: adapt the approach, write our own.** The ±2 day window, the 7.5% amount tolerance and the three-occurrence minimum are sensible starting parameters. Credit Actual in the README.

### 2.6 Found 2026-11-10, not yet assessed

From one developer-index search. Check each licence before reading any code.

- `banksheet` (dev.to write-up): local-only statement parser with a plugin system. Language, licence and bank coverage unknown.
- [spencerki/credit-card-statement-parser](https://github.com/spencerki/credit-card-statement-parser): scripts for TD, RBC, CIBC and Neo credit-card PDFs.
- [riebart/bmostatementparsers](https://github.com/riebart/bmostatementparsers): Python + `pdftotext` regular expressions for BMO statements.

None appears to be client-side TypeScript.

## 3. PDF text extraction libraries

| Library                                                | Version (published)  | Licence               | Positions available?                                                      | Notes                                                                                                                  | Verdict                                                                |
| ------------------------------------------------------ | -------------------- | --------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [`pdfjs-dist`](https://github.com/mozilla/pdf.js)      | 6.5.438 (2026-11-01) | Apache-2.0            | Yes: `str`, `transform`, `width`, `height`, `fontName`, `hasEOL` per item | Mozilla-maintained, 54,120 stars. Engines: Node ≥ 22.13 or ≥ 24. Minified library 464 kB, worker 1.3 MB (uncompressed) | **Use**                                                                |
| [`unpdf`](https://github.com/unjs/unpdf)               | 2.1.0 (2026-10-30)   | MIT                   | Via the underlying pdf.js proxy                                           | Convenience wrapper that bundles its own pdf.js build; engines Node ≥ 24                                               | Skip: adds a layer without removing work                               |
| `mupdf` (MuPDF.js)                                     | 1.28.6 (2026-11-09)  | **AGPL-3.0-or-later** | Yes (structured text)                                                     | 14.3 MB unpacked WASM package                                                                                          | Reject: licence and size                                               |
| `pdf-oxide-wasm`                                       | 0.3.77               | MIT OR Apache-2.0     | Not evaluated                                                             | Rust/WASM; its PyPI page claims speed and pass-rate advantages that were **not** independently verified                | Not evaluated further; revisit only if pdf.js fails on real statements |
| `pdf-parse` 2.4.5, `pdf2json` 4.1.1, `pdfreader` 3.0.8 | —                    | Apache-2.0 / MIT      | Varies                                                                    | Registry metadata only; Node-oriented wrappers                                                                         | Skip                                                                   |
| Pyodide (314.0.7) + Python libraries                   | —                    | MPL-2.0               | —                                                                         | 13.9 MB package before any PDF library; see §2.1 for the PyMuPDF caveat                                                | Reject for MVP                                                         |

### `pdfjs-dist` assessment

- **Advantages:** the reference implementation used in Firefox; positioned text is exactly what a column-geometry parser needs; exposes PDF metadata (Producer, Creator, Title) for bank detection; runs its parsing in its own Web Worker in browsers; works in Node for tests and tooling.
- **Disadvantages:** large worker file; text items can be fragmented or merged unpredictably depending on how the bank generated the PDF; the API is low-level.
- **Integration difficulty:** medium. The library call is simple; turning items into reliable table rows is the real work and is ours to build.
- **Maintenance and security:** very actively maintained. The package includes WASM image decoders and an optional native canvas dependency (`@napi-rs/canvas`) that text extraction does not need. PDFs are untrusted input, so pin the version and keep the worker on the same origin.
- **Known constraint:** do not run pdf.js _inside_ another worker. Its display layer expects to create its own worker, and nesting has a long history of problems (see [mozilla/pdf.js#10319](https://github.com/mozilla/pdf.js/issues/10319)). Call it from the main thread and let it use its built-in worker.

## 4. Feasibility spike

Throwaway code, not kept in the repository.

- **Setup:** a synthetic two-page, 58-transaction statement-like PDF generated with ReportLab. Features: right-aligned amount columns, the date printed only once per day, multi-line descriptions, a repeated header on page 2, opening and closing balance lines.
- **Method:** `pdfjs-dist` 6.5.438 (legacy build) on Node 22.23.4 → `getTextContent()` → group items into lines by y-coordinate → assign numbers to columns by right-edge position → reconcile in integer cents.
- **Result:** 58 of 58 transactions recovered; opening − withdrawals + deposits equalled the closing balance; all 58 per-row running balances matched; multi-line descriptions joined correctly; total run time about 170 ms including library start-up. `getMetadata()` returned Producer and Creator.
- **What this proves:** the API shape in the current version, and that geometry-based row reconstruction plus reconciliation is workable.
- **What it does not prove:** anything about real bank PDFs. Real statements may fragment text per glyph, omit spaces, include hidden text, or use fonts that need character maps. The first real statement must go through extraction in M5 before any parser is written.

## 5. Front-end stack and tooling

| Tool                               | Version                                                | Licence           | Compatibility facts checked                                                                                                                                              | Verdict                                                                                                     |
| ---------------------------------- | ------------------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Node.js                            | 24.22.2 "Krypton" (LTS); 26.13.0 "Lithium" is also LTS | —                 | Satisfies `pdfjs-dist` (≥ 22.13), Vite 8, Vitest 5                                                                                                                       | **Node 24 LTS**                                                                                             |
| Vite                               | 8.3.7                                                  | MIT               | Engines `^20.19.0 \|\| >=22.12.0`                                                                                                                                        | **Use**                                                                                                     |
| `@vitejs/plugin-react`             | 6.3.0                                                  | MIT               | Peer `vite ^8.0.0`                                                                                                                                                       | **Use**                                                                                                     |
| `@types/react`, `@types/react-dom` | 19.3.0                                                 | MIT               | Types for React 19                                                                                                                                                       | **Use** (pinned; in approved-deps.json)                                                                     |
| `@types/node`                      | 26.6.6                                                 | MIT               | Node types for `tools/` (fs, path); `npm view` 2026-11-11: latest                                                                                                        | **Use** (pinned; in approved-deps.json)                                                                     |
| React / React DOM                  | 19.3.1                                                 | MIT               | —                                                                                                                                                                        | **Use** (ADR-007)                                                                                           |
| TypeScript                         | 7.0.2                                                  | Apache-2.0        | See the finding below                                                                                                                                                    | **Use, with a fallback**                                                                                    |
| Biome                              | 2.6.6                                                  | MIT OR Apache-2.0 | No dependency on the TypeScript package                                                                                                                                  | **Use** for lint and format                                                                                 |
| ESLint + `typescript-eslint`       | 10.14.0 / 8.72.2                                       | MIT               | `typescript-eslint` peer range is `typescript >=4.8.4 <6.1.0`                                                                                                            | Reject for now: incompatible with TypeScript 7                                                              |
| Vitest                             | 5.1.0                                                  | MIT               | Peer `vite ^6.4.0 \|\| ^7 \|\| ^8`; Node `^22.12 \|\| ^24 \|\| >=26`                                                                                                     | **Use**                                                                                                     |
| `@playwright/test`                 | 1.65.0                                                 | Apache-2.0        | Node ≥ 20                                                                                                                                                                | **Use** for end-to-end and network assertions                                                               |
| `fast-check`                       | 4.10.2                                                 | MIT               | —                                                                                                                                                                        | **Use** for property tests                                                                                  |
| `@vitest/coverage-v8`              | 5.1.0                                                  | MIT               | Same version as Vitest                                                                                                                                                   | **Use** for the 90% core coverage target                                                                    |
| `@axe-core/playwright`             | 4.14.1                                                 | MPL-2.0           | Dev-only; file-level copyleft does not affect the app's licence                                                                                                          | **Use** in M3                                                                                               |
| `pdf-lib`                          | 1.17.1 (last published 2022-05-12)                     | MIT               | Unmaintained since 2022                                                                                                                                                  | Candidate PDF writer for `tools/make-synthetic.ts`; decide in M5 against a hand-written minimal PDF         |
| Tailwind CSS + `@tailwindcss/vite` | 4.3.5                                                  | MIT               | Peer includes `vite ^8`                                                                                                                                                  | **Use**                                                                                                     |
| PapaParse                          | 5.7.1 (npm, checked 2026-11-11)                        | MIT               | See §8                                                                                                                                                                   | **Use** for CSV input (M1) and output; own sanitising on output. Pinned with `@types/papaparse` 5.5.2 (MIT) |
| `pdfjs-dist`                       | 6.5.438 (npm, checked 2026-11-14)                      | Apache-2.0        | Engines `node >=22.13.0 \|\| >=24`; legacy build runs in Node (tests, `pdf:dump`); optional dep `@napi-rs/canvas` 1.1.1 (native, MIT, Node rendering only, unused by us) | **Use**, exact pin (M5)                                                                                     |
| `vite-plugin-pwa`                  | 2.0.0                                                  | MIT               | Peer includes `vite ^8`                                                                                                                                                  | Post-MVP                                                                                                    |
| Comlink                            | 4.4.2 (last published 2024-11-07)                      | Apache-2.0        | —                                                                                                                                                                        | Not needed in MVP (ADR-008)                                                                                 |
| Zod 4.6.7 / Valibot 1.5.0          | —                                                      | MIT               | —                                                                                                                                                                        | Not needed in MVP; profiles are typed TypeScript objects                                                    |
| `date-fns` 4.4.0, `rrule` 2.8.1    | —                                                      | MIT / BSD-3       | —                                                                                                                                                                        | Not needed; plain-date helpers are about 30 lines                                                           |
| Preact 11.2.0 / Svelte 5.57.3      | —                                                      | MIT               | —                                                                                                                                                                        | Considered and not chosen (ADR-007)                                                                         |

**Finding — TypeScript 7 and linting.** `typescript@latest` is 7.0.2, and `typescript-eslint` 8.72.2 does not accept it. Biome avoids the conflict because it does not use the TypeScript package. If any other tool turns out to need the TypeScript 6 API, pin TypeScript to the 6.0.x line; nothing else in the stack changes. Verifying `tsc --noEmit` runs clean is an M0 acceptance item.

**Dependency review, 2026-12-06.** `npm audit` (full tree and `--omit=dev`): found 0 vulnerabilities. `npm ls --prod --depth=0` lists exactly four runtime dependencies, all exact pins: `papaparse` 5.7.1 (MIT), `pdfjs-dist` 6.5.438 (Apache-2.0), `react` 19.3.1 (MIT), `react-dom` 19.3.1 (MIT). Versions match `package.json`; licences confirmed with `npm view <pkg>@<version> license` and the installed `package.json` files. `pdfjs-dist` also installs its optional native dependency `@napi-rs/canvas` 1.1.1 (MIT), unused by the app.

## 6. Hosting

| Option                                                                             | Cost                                                                                                                | Custom response headers                                                                                  | Verdict                                                        |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/headers/) | Free plan: up to 20,000 files, 25 MiB per file ([limits](https://developers.cloudflare.com/pages/platform/limits/)) | Yes, through a `_headers` file; the official docs show a `Content-Security-Policy` example               | **Primary**                                                    |
| GitHub Pages                                                                       | Free                                                                                                                | No documented way to set custom headers; a `<meta>` CSP still works but cannot express `frame-ancestors` | **Fallback** — the app must not depend on header-only features |
| Vercel / Netlify                                                                   | Free tiers                                                                                                          | Yes                                                                                                      | Not needed                                                     |

The build output is plain static files, so switching hosts is a configuration change, not a code change.

## 7. Claude Code configuration guidance (for `CLAUDE.md`)

From the official docs ([memory](https://code.claude.com/docs/en/memory.md), [best practices](https://code.claude.com/docs/en/best-practices.md)):

- A project `CLAUDE.md` lives at `./CLAUDE.md` or `./.claude/CLAUDE.md` and loads every session.
- Target under 200 lines; write instructions concrete enough to verify.
- `@path` imports load the imported file into context every session. Paths written inside backticks are not imported. The project file therefore references the `docs/` files in backticks so they are read on demand.
- `deny` rules hold in every permission mode. **Correction (2026-11-10):** a `Read` deny rule covers Claude's file tools and shell commands that name the file (`cat`, `head`, `tail`, `sed`, redirects), but not `grep -r` from a parent directory or scripts that open files themselves (Node, Python) ([permissions](https://code.claude.com/docs/en/permissions.md)). OS-level enforcement needs `sandbox.filesystem.denyRead`, which covers child processes but not MCP servers, hooks or the Read tool ([sandboxing](https://code.claude.com/docs/en/sandboxing.md)). MCP tool calls are covered only by a `PreToolUse` hook, which also fires for subagents ([hooks](https://code.claude.com/docs/en/hooks.md)).
- On macOS, Go-based CLIs such as `gh` can fail TLS inside the sandbox; the docs recommend `sandbox.excludedCommands`.
- An `allow` rule in `settings.local.json` does not override an `ask` rule in `settings.json`; permission arrays merge across scopes ([settings](https://code.claude.com/docs/en/settings.md)).

## 8. Small but consequential findings

1. **CSV formula escaping breaks negative amounts.** `Papa.unparse(rows, { escapeFormulae: true })` correctly neutralised a description beginning with `=`, but it also turned the amount `-12.50` into `'-12.50`, which is no longer a number. Decision: sanitise text fields ourselves and leave numeric fields untouched.
2. **`unpdf` needs Node ≥ 24** by its engines field; `pdfjs-dist` works from 22.13. One more reason to use `pdfjs-dist` directly.
3. **pdf.js ships WASM image decoders** (JPEG 2000, JBIG2, colour management). Text extraction should not need them, which would let the CSP omit `'wasm-unsafe-eval'`. Confirm in M5 with a real statement.

## 9. Build, adapt or reuse

| Component                                           | Decision                                                                                   | Basis                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| PDF text and metadata extraction                    | **Reuse** `pdfjs-dist`                                                                     | §3                                                                         |
| Line and column reconstruction from positioned text | **Build**                                                                                  | No suitable browser library found; this is the core technical contribution |
| Bank profiles (Canadian formats)                    | **Build**, informed by facts from monopoly and bankstate                                   | §2.1, §2.2, ADR-006                                                        |
| Balance reconciliation                              | **Build** (idea adapted from monopoly's safety check)                                      | §2.1                                                                       |
| Redacted fixture workflow                           | **Adapt the idea** from monopoly's contributor guide to positioned-text JSON               | §2.1                                                                       |
| Recurring-charge detection                          | **Build**, parameters adapted from Actual Budget                                           | §2.5                                                                       |
| Merchant name normalisation                         | **Build** (rules, a small alias table, and a filtered name-suggestion-index copy, ADR-021) | Third-party enrichment APIs would send data off-device; §13                |
| CSV writing                                         | **Reuse** PapaParse, plus our own text sanitiser                                           | §8                                                                         |
| UI framework, build, tests, lint                    | **Reuse** (React, Vite, Vitest, Playwright, Biome)                                         | §5                                                                         |
| Hosting and security headers                        | **Reuse** Cloudflare Pages                                                                 | §6                                                                         |
| Backend, database, auth, analytics                  | **None**                                                                                   | ADR-001                                                                    |

## 10. Corrections to the earlier gap analysis

- monopoly has 437 stars today (the earlier report recorded about 426).
- Bank-PDF-To-CSV was described as a generic client-side converter with unknown Canadian support. Reading the source shows it supports three UK banks only.
- New and material: monopoly's Canadian bank support has no committed fixtures. The sample-statement problem is not solved anywhere upstream, which makes assumption A1 in the PRD the single biggest project risk.

## 11. Still unverified

- Behaviour of `pdfjs-dist` on real statements from each bank.
- Whether Digital ToolPad or other closed tools handle Canadian statements.
- Minimum browser versions for `pdfjs-dist` 6.x.
- Whether Cloudflare's dashboard exposes aggregate request counts for a Pages project without client-side scripts.
- What CSV export each bank offers and how far back it goes. The owner's bank offers 12 months or more (his report, 2026-11-10); the column layout of each bank's file is unknown until the M1 fixtures.
- All market and pricing claims in §1.
- Everything in §12 that comes from a vendor page.

## 12. Market re-check for the re-scope (2026-11-10)

Four web searches, read as summaries. Most sources are vendor pages or vendor blogs, so treat every line as a lead, not a fact, and re-verify before using it in public copy. No users were interviewed. This is the evidence behind ADR-018.

| Question                                                                   | Finding                                                                                                                                                            | Source                                                                                                                                                                                   | Confidence                                                       |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Do bank-free subscription trackers find charges automatically?             | The ones found (SubTracker, SubLedger, SubStop) are manual entry. One vendor states that bank-free tools cannot see charges the user does not enter                | [subtracker.io](https://www.subtracker.io/best/track-subscriptions-without-linking-bank), [subdupes.com](https://www.subdupes.com/blog/subscription-tracker-without-bank-linking)        | Low to medium: vendor pages                                      |
| Is there a local, no-upload statement converter that names Canadian banks? | Several browser-only converters exist. None found lists TD, RBC, CIBC, Scotiabank or BMO, and none detects recurring charges                                       | [local-bank-statement-csv.pages.dev](https://local-bank-statement-csv.pages.dev/), [pdfca.vercel.app](https://pdfca.vercel.app/en/guides/pdf-to-csv)                                     | Low: not tested                                                  |
| Is consumer-driven banking (open banking) live in Canada?                  | No confirmed launch date found. The Bank of Canada was still gathering information in March 2026; analysts point to late 2026 or 2027                              | [openbankingtracker.com](https://openbankingtracker.com/blog/open-banking-canada-what-is-coming-in-2026-and-2027)                                                                        | Medium: newest source is mid-2026; check the Bank of Canada site |
| How much history do bank exports give?                                     | One vendor guide says TD's activity search reaches 18 months; another says BMO has no CSV export of full statements. Older months are available as PDF eStatements | [invoicedataextraction.com](https://invoicedataextraction.com/blog/td-bank-statement-to-excel), [docuclipper.com](https://www.docuclipper.com/blog/convert-bmo-bank-statement-to-excel/) | Low: vendor guides; confirm with the owner's own exports in M1   |
| Can descriptions identify every subscription?                              | One vendor notes that app-store subscriptions appear only as Apple or Google on a statement                                                                        | [subdupes.com](https://www.subdupes.com/blog/subscription-tracker-without-bank-linking)                                                                                                  | Medium: matches common experience; drives FR-14                  |

**Not found:** any r/PersonalFinanceCanada thread on the topic (the search returned none), and whether Rocket Money is still unavailable in Canada.

**What it changed.** CSV import became the first input (ADR-018); annual detection, the calendar file, the summary download and the ambiguous-charge label were added to the PRD.

## 13. Brand list and bank description codes for the decoder (2026-11-25)

Checked for ADR-021. Licences were read from the files and registry entries named below on 2026-11-25. Not legal advice; the owner may still want to confirm the brand-list choice.

| Candidate                                  | Licence, as read                                                                                                                                                                                                                                                                              | Fit                                                                                                                                                                                                                                             | Verdict                                                                                                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenStreetMap name-suggestion-index (NSI)  | BSD-3-Clause: [`LICENSE.md`](https://github.com/osmlab/name-suggestion-index/blob/main/LICENSE.md) and the README's licence section; npm `name-suggestion-index` 9.0.20261121 reports `BSD-3-Clause`, modified 2026-11-21. Neither file names a separate data licence (no ODbL or CC0 clause) | Brands of physical chains with a display name, Wikidata ID and a `locationSet` (ISO codes, `001` for worldwide). `data/brands/amenity/cafe.json`: 513 items, 29 include `ca`, 80 carry `matchNames`. No card descriptors and no online services | **Use**, as a build-time filtered copy with the BSD notice kept (ADR-021). BSD-3 only asks for the notice and no endorsement, so it fits the MIT repo (ADR-006) |
| Wikidata                                   | CC0 for the main, Property and Lexeme namespaces ([Wikidata:Licensing](https://www.wikidata.org/wiki/Wikidata:Licensing))                                                                                                                                                                     | Has brands, but no descriptor forms and no ready brand list; would need SPARQL queries and our own filtering                                                                                                                                    | Not needed now: NSI already links each brand to its Wikidata ID. Usable later without a licence problem                                                         |
| Wikipedia lists of brands                  | CC BY-SA 4.0 and GFDL ([Wikipedia:Copyrights](https://en.wikipedia.org/wiki/Wikipedia:Copyrights))                                                                                                                                                                                            | Prose lists, not data                                                                                                                                                                                                                           | **Cannot be copied** into this MIT repo without a new ADR (share-alike)                                                                                         |
| `matlas` (PyPI 0.1.0, uploaded 2026-07-05) | Apache-2.0 per the PyPI metadata (`license_expression`, classifier); the repository's LICENSE file was not read                                                                                                                                                                               | Descriptor clean-up for the US and India, in Python, described as agentic                                                                                                                                                                       | Not used: wrong country, wrong language, and an agentic design conflicts with ADR-013                                                                           |
| A ready MIT or CC0 card-descriptor dataset | None found in one web search                                                                                                                                                                                                                                                                  | n/a                                                                                                                                                                                                                                             | Not found. Online services go in a hand-written alias table, each entry backed by a public source                                                               |

Measured 2026-11-25 (`dist/json/nsi.min.json` of 9.0.20261121, 12.4 MB, from cdn.jsdelivr.net): `npm run brands:build` keeps brands under `shop/*` and amenity cafe, fast_food, restaurant, pharmacy, fuel, ice_cream, bar and pub whose location set includes `ca` or `001` and does not exclude `ca`, drops non-Latin forms, forms under four characters, one-word `matchNames` forms, a short list of ordinary English words and any form claimed by two brands: 1,353 brands, 92 KB source, 22 KB gzipped. Nothing imports `brands.ts` yet, so the bundle is unchanged until the readout wiring (#36); re-measured when the readout wired it in (2026-11-26): the main chunk grows from 87.3 KB to 112.4 KB gzipped (+25 KB), the pdf.js chunk is unchanged; cut kinds if AC-9 timing suffers. ODbL would matter only for data taken from the OpenStreetMap database itself; NSI's own licence file states BSD-3 for its files. NSI's candidates come partly from a scan of OpenStreetMap, so the owner should confirm that this is enough before the first copy is committed.

**Update 2026-12-18 (#95, ADR-038).** Searched again for a TD page that explains `TFR-FR`, `TFR-TO`, `NON-TD ATM W/D` or `RTN NSF` (two web searches, one limited to td.com): none found; the only hit was a third-party beginner's guide, which is not a source. ADR-038 therefore lets the owner's reading of their own statements stand as the source for a general meaning of these words (`bankTerms` in `src/core/profiles/tdChequing.ts`). The one-letter tails stay unverified and unexplained.

**TD description codes.** No public TD source found that explains the one-letter tails such as `_V`, or words such as `TFR-FR`. Checked: a web search for TD statement codes and suffixes; TD's "Guide to Canadian Banking Terms" booklet ([PDF](https://www.td.com/ca/en/personal-banking/documents/pdf/F21_N2C_Banking_Terms_Booklet_English.pdf), read in full: general terms, no statement codes); TD's correspondent-banking posting codes ([page](https://correspondentweb.td.com/postingCode.html), interbank codes, not retail statement tails). A one-letter field in a TD bank-to-bank file format is not evidence for a consumer statement. **The meanings are unverified**, so TD's `bankCodes` table stays empty until the owner finds a TD source (a statement legend, a help page or an answer from TD in writing) and records it here.

## 14. Fonts (2026-11-25)

Three fonts for the UI restyle, all SIL OFL-1.1: Nunito Sans (headings, weights 800 and 900), DM Sans (body, 400, 500 and 700) and Shantell Sans (one handwritten line, 400). Source: the `@fontsource` packages at v5.3.0; `npm view` confirmed the OFL-1.1 licence on 2026-11-25. Only the latin `woff2` files were copied into `src/assets/fonts/` with the licence texts beside them. The packages are not installed, so there is no new dependency.

Why these: the display and text faces of the reference style (Really Sans, Moniker) are not verified as free to use, so they are unverified and not used. Nunito Sans, DM Sans and Shantell Sans are the substitutes with a known licence.

CSP: the fonts are bundled by Vite and served from our own origin, so `font-src 'self'` (already in `vite.config.ts` and `docs/ARCHITECTURE.md`) covers them. No change to the policy.

## 15. Browser minimums from the theme (2026-11-25)

The dark theme (PR #59) uses CSS `light-dark()` and `color-mix()`. `light-dark()` needs Chrome and Edge 123, Firefox 120 or Safari 17.5; on an older browser the colour tokens are invalid and the page renders unstyled. PRD NFR-4 targets current Chrome, Edge, Firefox and Safari, so this is accepted; M5 should state these versions as the supported minimum (versions from the reviewer's recollection of MDN, not re-checked against caniuse).

## 16. Market re-check before the TD-first decision (2026-12-08)

Searches and page reads on 2026-12-08, plus a reading of Reddit threads through a data provider. Most sources are vendor pages, so every row is a lead to re-verify before it appears in public copy (M4 task 4). This is the evidence behind ADR-030.

| Question                                                  | Finding                                                                                                                                                                                                                           | Source                                                                                                                                                                | Confidence                                      |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Is there a no-upload subscription scanner for statements? | Yes: a free scanner that reads CSV or PDF in the browser and matches a catalog of 195 services. It lists US banks only and sets analytics cookies                                                                                 | [lowermysubs.com/scan](https://www.lowermysubs.com/scan) (read 2026-12-08)                                                                                            | Medium: vendor page, not tested                 |
| Is there a Canadian statement converter?                  | Yes: a paid converter for RBC, TD, BMO, CIBC, Scotiabank and others. It uploads the PDF and uses AI verification; plans start at CAD 10 a month; it does not find recurring charges on the page read                              | [statementcsv.ca](https://www.statementcsv.ca/) (read 2026-12-08)                                                                                                     | Medium: vendor page, not tested                 |
| Is open banking live in Canada?                           | No. On 2026-11-20 the Department of Finance designated the technical standards body (FDX) and the complaints body (OBSI). Draft regulations were pre-published on 2026-06-26 and will come into force in stages; no date is given | [canada.ca news release](https://www.canada.ca/en/department-finance/news/2026/11/canada-takes-next-steps-in-implementing-the-consumer-driven-banking-framework.html) | High: government source                         |
| Do Canadians want a tool that does not link their bank?   | Threads on r/PersonalFinanceCanada show people avoiding bank links over terms of service and fraud worries, and importing downloaded files into spreadsheets or Actual Budget                                                     | [reddit search results](https://www.reddit.com/r/PersonalFinanceCanada/comments/1soiwmn/what_is_the_best_free_budget_tracking_app_to/)                                | Low: forum opinions                             |
| Which banks offer a CSV download, and how far back?       | Forum answers say Scotiabank (website, not app), Simplii and CIBC allow it, and that TD keeps 6 to 18 months. The owner re-checked on 2026-12-10 that his TD chequing offers none                                                 | [reddit thread](https://www.reddit.com/r/PersonalFinanceCanada/comments/100zqa9/does_any_canadian_bank_allow_downloading_csv/), owner check                           | Low for other banks; the TD point is first-hand |

**Not confirmed:** that the scanner or the converter behave as their pages say; whether either supports TD statements in practice; the size of the Quebec and credit-union audience.

**What it changed.** ADR-030: TD first. PRD section 2 no longer says no comparable tool exists.

## 17. Cancel pages for the service catalog (2026-12-17)

**Method.** `curl -sL` with a browser user agent on 2026-12-17, then reading the status code and the `<title>` of the raw HTML, and `grep`s of the raw HTML of the Netflix cancel page (for `cancelplan`) and of the Netflix, YouTube Premium and Google Play pages (for descriptors, below). Script-rendered pages return little raw HTML, so an empty result for them means "not visible without a browser", not "absent". Evidence for ADR-036 and #98; the steps on each page were not checked.

| Service         | URL                                                                      | Status and raw-HTML result                                                    | What it shows               |
| --------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------- |
| Netflix         | https://help.netflix.com/en/node/407                                     | 200, title "How to cancel Netflix", contains a link to netflix.com/cancelplan | Page exists and matches     |
| YouTube Premium | https://support.google.com/youtube/answer/6308278                        | 200, title "Cancel YouTube Premium or YouTube Music Premium"                  | Page exists and matches     |
| Google Play     | https://support.google.com/googleplay/answer/7018481                     | 200, title "Cancel, pause, or change a subscription on Google Play"           | Page exists and matches     |
| Spotify         | https://support.spotify.com/ca-en/article/cancel-premium/                | 200, title "Spotify" only                                                     | Exists; content not visible |
| Apple           | https://support.apple.com/en-ca/118428                                   | 200, no title in raw HTML                                                     | Exists; content not visible |
| Disney+         | https://help.disneyplus.com/article/disneyplus-cancel-subscription       | 200, no title in raw HTML                                                     | Exists; content not visible |
| Adobe           | https://helpx.adobe.com/ca/manage-account/using/cancel-subscription.html | 403 to `curl`                                                                 | Not reachable this way      |

**Descriptors.** The raw HTML of the Netflix, YouTube Premium and Google Play pages above was searched for `NETFLIX.COM`, `GOOGLE *` and `YouTubePremium`; no match. That is the whole check: it does not show these pages lack a descriptor in rendered form, and no other page was searched. Later the same day: a web search limited to help.netflix.com, support.spotify.com, support.google.com and support.apple.com for how a Netflix charge appears on a statement returned only pages about unrecognised charges, payment history and billing dates, and the raw HTML of help.netflix.com/en/node/1019 and /node/41049 held no `NETFLIX.COM`, "appears as" or "descriptor" text. The search tool itself reported that it could not find the descriptor wording. No public descriptor source is therefore recorded for any service.

**What it changed.** ADR-036: the catalog waits for a sourced descriptor per entry (ADR-021); cancel links alone are not enough.
