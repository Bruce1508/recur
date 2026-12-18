# PRD — Rewind

|             |                                                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Status**  | Draft v0.6 — ADR-034 accepted 2026-12-12: the product is Rewind, a year-in-review (§1, §9a, AC-19 to AC-33)                 |
| **Owner**   | Bruce Vo                                                                                                                    |
| **Date**    | 2026-11-10, rewritten for Rewind 2026-12-12                                                                                 |
| **Related** | `docs/RESEARCH.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/internal/ROADMAP.md`, `docs/internal/REWIND-PLAN.md` |

The product name is **Rewind** (owner, 2026-12-12). No trademark search has been done; do one before buying a domain or launching. The repository keeps the name `recur` until the owner renames it. "Wrapped" is Spotify's trademark and is never used.

## 1. Summary

A free, open-source web app that runs entirely in the browser. A person drops in a year of the statements their Canadian bank lets them download (TD chequing PDFs first) and watches their year as a story: full-screen cards that reveal where the money went, their top places, a quiz, a money personality, the subscriptions on repeat, and a share card. Every figure is checked against the statement's own balances, and each card says whether the statements behind it are verified. No bank login, no account, no upload.

The engine underneath is the one built in M1 to M9: verified PDF parsing, the merged ledger, the decoder and recurring detection. The recurring list becomes the "On repeat" card; the readout and the merged CSV export stay available after the story (ADR-034).

One-line pitch: _a year-in-review of your bank statements, checked against their own balances, that never leaves your browser._

Earlier framings, kept for the record: the subscription finder (v0.1 to v0.5; ADR-018 put CSV first, ADR-019 put PDF first, ADR-030 put TD first) and the transaction readout (§1a, ADR-021). Their requirements still hold as the engine's requirements.

## 1a. Transaction readout (ADR-021, accepted 2026-11-25)

A second persona is added: **P4, the person who loses track of spending and cannot read their own statement** ("what is this charge?"). For P4 the product becomes a readout: where the money went, and what each line probably is, with every figure checked against the statement. A chatbot can also explain a statement, so the claim is verified numbers that never leave the device, not better explanations. Descriptions that cannot be decoded are shown as unknown, never guessed. New requirements FR-16 to FR-18 and acceptance criteria AC-16 to AC-18 come with it. The owner's description census (two real TD statements, counts only) found 89% of lines readable text with noise around it, 7% code-like and 4% with a processor prefix, so cleaning rules and a brand table carry most of the decoding and code-like lines stay unknown (ADR-021). Budgets, goals and categories remain non-goals: the readout groups by decoded name, never by spending category.

## 2. Problem

1. Rocket Money, the best-known subscription finder, is US-only (carried over from the November 2026 gap analysis; re-verify before using it in public copy).
2. Canadian alternatives that detect subscriptions automatically require connecting a bank account through an aggregator. Many people will not do that.
3. Manual trackers do not find the subscriptions a user has forgotten, which is the whole point. The trackers that advertise "no bank link" are manual (`docs/RESEARCH.md` §12).
4. Open-source statement parsers that support Canadian banks exist, but they need Python and native libraries, or they run on a server that receives the PDF (see `docs/RESEARCH.md` §2).
5. Canada's consumer-driven banking framework had no confirmed launch date when checked on 2026-11-10, so automatic detection still means sharing bank credentials with an aggregator (`docs/RESEARCH.md` §12).

The gap, as first found on 2026-11-10: no tool found is (a) fully client-side, (b) usable with Canadian banks' own files, and (c) able to detect recurring charges automatically.

6. **Narrowed on 2026-12-08** (`docs/RESEARCH.md` section 16, to be re-verified before public copy): a browser-only subscription scanner for US banks exists, and so does a paid, server-side converter for Canadian statements. What was not found together is TD PDF support, nothing uploaded, no analytics, free and open source, and figures checked against the statement's own balances. ADR-030 builds on that and puts TD first.

## 3. Users and use cases

Reconsidered for Rewind on 2026-12-12 (ADR-034).

| Persona                                                                           | Need                                                                          | Primary use case                                                                                                          |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **P1 — Curious Canadian** (student or early-career, TD customer, on a phone)      | See their own year with money, privately, and maybe share the fun part        | Tries the demo, downloads a year of TD statements, drops them in, plays the story, saves a share card with amounts hidden |
| **P3 — Evaluator** (recruiter, engineer, potential contributor, cautious visitor) | Judge the project in under two minutes without owning a Canadian bank account | Plays the demo story, opens a receipt to see the figures are checked, reads the README                                    |
| **P4 — Loose spender** (ADR-021)                                                  | See where the money went and what unfamiliar lines are, without setup         | After the story, opens the readout, labels the few lines they recognise                                                   |
| **P2 — Spreadsheet budgeter / self-employed**                                     | Transactions as CSV for a spreadsheet or bookkeeping tool                     | Drops statements, skips the story, downloads one merged CSV                                                               |

P1 is the primary persona. The old P1 (find forgotten subscriptions) is served by the "On repeat" card and the recurring list after the story. P3 matters more than before: a recap is judged by its demo, and most first visitors will not hand over their own statements until the demo has made them curious. P2 and P4 keep the features built for them; nothing new is built for them in M10 to M12.

## 4. Goals, non-goals and success metrics

**Goals (in priority order, changed by ADR-034)**

1. A year-in-review people want to see: drop a year of statements (or press the demo) and play a story of the year in about a minute, at zero marginal cost.
2. Correct or says it is not. Wrong numbers presented confidently are the worst outcome for a finance tool; every card says whether its statements are verified, and every figure opens the lines behind it.
3. Private by construction: nothing leaves the browser, and the share card hides amounts unless the person turns them on.
4. A resume-grade project with one hard, explainable technical component: verified extraction of tabular financial data from PDFs, in the browser.
5. TD first (ADR-030): TD offers no CSV download, so a TD customer's only route is the PDF. Make TD chequing solid, and say so plainly, before adding another bank.

**Non-goals**

- Budgeting, spending categories, net-worth tracking, bank connections. Places are grouped by decoded name, never by category.
- Comparisons with other people (ages, twins, leaderboards): they need a server and telemetry (ADR-001).
- Spotify's name, logo, colours or layouts. Only the format (stories, reveals, a share card) is used.
- Judging the person: no "you wasted", no advice. Awkward numbers get humour or are left out.
- Cancelling subscriptions on the user's behalf.
- Any server, account system, or stored user data.
- Any LLM in the product path, including the year title and the personality copy.
- Supporting every Canadian bank at launch.

**Success metrics** (measured 4 weeks after launch)

| Metric                                                   | Target | How measured                                    |
| -------------------------------------------------------- | ------ | ----------------------------------------------- |
| Fixture corpus fully reconciled                          | 100%   | CI                                              |
| Outside testers who tried it on their own export (AC-15) | ≥ 5    | Validation notes in `docs/internal/PROGRESS.md` |
| Of those testers, imports that worked without help       | ≥ 80%  | Same notes                                      |
| Of those testers, went from the demo to their own year   | ≥ 3    | Same notes                                      |
| Of those testers, saved or would save a share card       | ≥ 2    | Same notes (asked, not measured)                |
| Real export layouts backed by redacted fixtures          | ≥ 2    | Supported-files table                           |
| GitHub stars                                             | ≥ 25   | GitHub                                          |
| Fixtures or bug reports from people Bruce does not know  | ≥ 3    | GitHub issues                                   |
| Resume bullet backed by a live demo URL                  | Yes    | —                                               |

The product has no telemetry by design (it would undercut the privacy claim), so usage cannot be measured directly. That is an accepted cost; see ADR-001.

## 5. Assumptions

| ID  | Assumption                                                                                                                                                              | Status                                                                                                                                                                             | How to validate                                 | If false                                                                            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------- |
| A1  | Bruce can obtain ≥ 3 consecutive monthly PDF statements for at least one chequing account and one credit card at a Big-5 bank                                           | **Confirmed 2026-11-10: TD chequing + CIBC credit card**                                                                                                                           | Bruce checks his online banking                 | Start with whatever formats he has; if none, the project is not viable as specified |
| A2  | Statements are digital PDFs with a real text layer, not scans                                                                                                           | Unconfirmed                                                                                                                                                                        | Select text in the PDF viewer                   | OCR is out of scope; those statements are unsupported                               |
| A3  | A bank's layout is stable enough that one profile covers at least 12 months of statements                                                                               | Unconfirmed; prior art warns that banks tweak formats                                                                                                                              | Parse statements from different months          | Profiles need variants; more maintenance                                            |
| A4  | Friends will share redacted fixtures for other banks                                                                                                                    | Unconfirmed                                                                                                                                                                        | Ask 2–3 people during M4                        | Bank coverage stays at what Bruce owns                                              |
| A5  | No existing client-side tool already parses Canadian statements well                                                                                                    | Partly verified: two were inspected and neither supports Canadian banks. Digital ToolPad is closed-source and untested                                                             | M0: Bruce tries it on one of his own statements | The differentiator narrows to the subscription finder; still viable                 |
| A6  | Three months of data is enough to detect monthly subscriptions                                                                                                          | Reasonable; matches the 3-occurrence approach in Actual Budget                                                                                                                     | Labelled test suite in M3                       | Require more statements; say so in the UI                                           |
| A7  | Bruce has roughly 15–20 hours a week for this through mid-December                                                                                                      | **Confirmed 2026-11-10: more than 20 hours a week**                                                                                                                                | Bruce confirms                                  | Timeline stretches; cut order is in `docs/internal/ROADMAP.md`                      |
| A8  | Canadian banks let customers download transactions as CSV, with enough history (≥ 12 months) and enough columns (date, description, amount) to detect recurring charges | Refuted for the owner's banks (2026-11-14): TD chequing and CIBC credit card offer PDF only (ADR-019). Other banks unverified; one vendor guide says BMO has no full-statement CSV | M4 testers from other banks                     | Those banks need PDF support (stage 2) or stay unsupported                          |
| A9  | People are willing to download a file from online banking and drop it into a web page                                                                                   | Unconfirmed                                                                                                                                                                        | M4 validation with ≥ 5 outside testers          | Re-plan at the stage gate (ADR-018)                                                 |

## 6. Constraints

- **Budget:** $0. Static hosting only; no paid APIs.
- **Marginal cost per user:** ≈ $0. All computation happens on the user's device.
- **Team:** one developer, part-time.
- **Time:** stage 1 in about 4 weeks (≈ 44–54 hours); stage 2 about 3 more weeks (≈ 32–38 hours).
- **Privacy:** real statements are personal financial data. They never enter the repository, CI, or an AI assistant's context.
- **Legal:** bank names are used descriptively only, with no logos. The app gives no financial advice. This is not legal advice either; see ADR-006 for licensing.

## 7. Requirements challenged

| Original idea                          | Problem                                                                                                                                                                                                           | Decision                                                                                                                                                                  |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Support all five big banks in 4 weeks  | No committed sample statements exist anywhere to test against (even the leading open-source parser ships none for Canadian banks). Unverified parsers for five banks are worth less than verified parsers for two | **MVP = 2 verified formats.** More banks arrive through redacted fixtures after launch                                                                                    |
| Run all parsing in a custom Web Worker | pdf.js already parses PDFs in its own worker. Our own logic handles a few thousand text items in milliseconds (spike: 2 pages end-to-end in ~170 ms)                                                              | **No custom worker in MVP.** Add one only if measurement shows a problem                                                                                                  |
| Offline PWA at launch                  | Useful for trust, but not needed: once the page is loaded it already works with the network off                                                                                                                   | **Post-MVP**                                                                                                                                                              |
| Port the bank rules from monopoly      | AGPL-3.0, written for a different extraction model, and untested by fixtures for Canadian banks                                                                                                                   | **Independent implementation**; use it as a source of facts about formats (ADR-006)                                                                                       |
| PDFs as the only input                 | Collecting monthly PDFs is tedious for users                                                                                                                                                                      | **Changed by ADR-018: CSV import is the first input**, because it serves most banks at once. PDF parsing is stage 2                                                       |
| Detect all subscriptions               | Annual subscriptions cannot be detected from under 13 months of data                                                                                                                                              | **Weekly, bi-weekly and monthly are the measured targets.** Annual is confirmed when the history holds two charges about a year apart, and "possible" otherwise (ADR-018) |
| Measure user counts                    | Requires telemetry, which contradicts the trust model                                                                                                                                                             | **No telemetry**; proxy metrics in §4                                                                                                                                     |

## 8. MVP scope

**In**

**Rewind v1 (M10–M12, ADR-034).** Built on the engine below.

- The story: full-screen cards, one fact each, tap or swipe to advance, segmented progress, phone first (390 px wide) and working on desktop. The v1 cards are listed in §9a.
- Receipts behind every figure and a Verified card.
- A share card: a story-sized PNG drawn in the browser, amounts hidden by default.
- A demo: a synthetic twelve-month ledger that makes every card worth seeing.
- After the story: the existing readout, recurring list, labels and CSV export.

Planned for v2, not v1: one share card per top place, and year over year when two years are loaded. Not planned: anything that compares the person with other people.

**Engine (built in M1–M9; the stage names below are historical)**

**Stage 1 — the launch (M1–M4)**

- Drag-and-drop one or many CSV transaction exports, from any bank.
- Automatic column detection, with a confirmation screen when the app is not sure. Tested layouts: synthetic CSV layouts only (ADR-019; TD and CIBC offer PDF only).
- A verification status for every file: checked against its running balance where the file has one, labelled "Cannot verify" where it does not.
- Merged, de-duplicated ledger across files; CSV export.
- Recurring-charge detection with cadence (weekly to annual), typical amount, monthly and yearly cost, price-change flag, confidence, and the evidence rows.
- Clear labels on charges whose real service cannot be known from the description (app-store and payment-processor charges).
- Take the result away: download the recurring list, and a calendar file with the next renewal dates.
- A three-step download guide for the supported banks, always visible on the first screen (PDF for TD; CSV help only for a bank that offers CSV and has been verified), and a static page `/td-statement-to-csv.html` with the same steps.
- "Try with sample data" demo using synthetic data.
- A "How to verify nothing is uploaded" panel.
- English UI.

**Stage 2 — PDF, built first (M5–M6, before M2–M4; ADR-019; M7 dropped, ADR-028)**

- PDF statements as a second input, for history older than the CSV export reaches and for accounts with no export.
- One verified PDF format, TD chequing, with balance reconciliation. The CIBC credit card format was dropped on 2026-11-25 (ADR-028); another bank is post-MVP.

**Out (post-MVP backlog)**

More PDF formats, French-language files, scanned PDFs (OCR), password-protected PDFs, saved sessions, categories and budgets, QIF import and export, OFX import. (OFX export shipped in #99 and the offline install in #101, 2026-12-17.)

Moved into scope on 2026-12-12 (#111 review): a phone-first layout. The story player is designed for a phone held upright (NFR-8); the readout and recurring list after the story still need only basic responsiveness.

## 9. Functional requirements

| ID    | Requirement                                                                                                                                                                                                                                                                                                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-1  | Accept one or more CSV files (stage 1) and PDF files (stage 2) by drag-and-drop or file picker. Reject other files with a clear message                                                                                                                                                                       |
| FR-2  | CSV: detect the columns; when unsure, ask the user to confirm them. PDF: detect the bank and statement type; if unknown, say so and link to "request support for this format"                                                                                                                                 |
| FR-3  | Extract every transaction: date (with correct year), description, amount, direction, and running balance where the statement prints one                                                                                                                                                                       |
| FR-4  | Check each file and show one of three states: **Verified**, **Mismatch** (with the difference), or **Cannot verify** (for example a CSV with no balance column)                                                                                                                                               |
| FR-5  | Merge statements into one ledger, remove duplicates from overlapping periods, and warn about missing months                                                                                                                                                                                                   |
| FR-6  | Export the ledger as CSV that opens correctly in Excel and Google Sheets and is safe from formula injection                                                                                                                                                                                                   |
| FR-7  | List recurring charges with cadence, typical amount, monthly-equivalent and annual cost, last and next expected date, confidence, and the underlying transactions                                                                                                                                             |
| FR-8  | Flag price changes in a recurring series                                                                                                                                                                                                                                                                      |
| FR-9  | Let the user dismiss a false positive for the current session                                                                                                                                                                                                                                                 |
| FR-10 | Provide a demo mode that loads a bundled synthetic statement set                                                                                                                                                                                                                                              |
| FR-11 | Offer "Report a parsing problem", which produces a redacted fixture file locally for the user to attach to a GitHub issue themselves. Nothing is sent automatically                                                                                                                                           |
| FR-12 | Export a calendar file (`.ics`) with the next expected date of each recurring charge                                                                                                                                                                                                                          |
| FR-13 | Download the recurring list as CSV and as a printable page, because nothing is stored between visits                                                                                                                                                                                                          |
| FR-14 | Label a charge as ambiguous when its description names only an app store or a payment processor                                                                                                                                                                                                               |
| FR-15 | Detect annual charges when the history holds two occurrences about a year apart; say how much history is needed when it is shorter                                                                                                                                                                            |
| FR-16 | (ADR-021) Decode each description into a readable name where a rule, bank code, brand list or behaviour supports it; show the source and a confidence; a reading from behaviour alone (for example, monthly with a stable amount) is a label, never a merchant name; show "unknown" otherwise and never guess |
| FR-17 | (ADR-021) A readout of where the money went: totals by decoded name for the period, the largest and the most frequent, new names that appeared this month, and lines that look unusual against earlier months                                                                                                 |
| FR-18 | (ADR-021) Let the user name a line once and apply it to every matching line; download the labels as a file (a user-initiated download, not storage) and load them later; nothing is stored by the app                                                                                                         |

## 9a. Rewind (ADR-034)

**Definitions.** Every card uses these, so two cards never count the same thing differently. They are implemented once in `src/core/rewind/`.

- **Loaded period:** from the first to the last date in the merged ledger.
- **Covered day:** a day inside the period of at least one loaded statement. Days in a missing month (FR-5) are not covered: a no-spend streak never runs through them, a month with no covered day is not counted anywhere (busiest month, the race, Explorer), and a month only partly covered is labelled partial.
- **Date:** the date printed on the statement, which may be the posting date rather than the day of the purchase (#111 review). Cards built on days (biggest day, no-spend streak, busiest weekday, Weekend Spender) say "by the date on your statement". The thresholds are not loosened for it.
- **Money out / money in:** the sum of every debit / credit in the ledger, to the cent. They include transfers between the person's own accounts, and the Money moved card says so.
- **Non-place line:** a line whose cleaned description names a money movement rather than a purchase, from a fixed word list kept in `src/core/rewind/` and shared with recurring detection: e-transfers and transfers between accounts, ATM cash, credit-card payments, cheques, loan and mortgage payments, payroll and other deposits, bank fees and interest. A bill paid to a named payee stays a place. The list is tested; a new entry needs a test.
- **Spending line:** a debit that is not a non-place line. A line the decoder cannot name is still a spending line (it counts in days, streaks and the biggest day) but is never a place.
- **Place:** the decoded name of a spending line whose reading is a name. A top place is never "unknown" and never a non-place. Each place card says how many spending lines were left out because they could not be named ("23 lines we couldn't name aren't counted").
- **Visit:** one spending line at a place.
- **Ties:** broken by a fixed rule written next to each figure, never by input order.

**Cards (v1).** Each row has an acceptance criterion in §11.

| Card                   | Shows                                                                            | AC    |
| ---------------------- | -------------------------------------------------------------------------------- | ----- |
| Intro                  | The loaded period, the number of statements, "nothing left your browser"         | AC-19 |
| First purchase         | The first spending line at a place we could name in the loaded period            | AC-21 |
| Money moved            | Money out, money in, number of spending lines, days with spending                | AC-19 |
| Top places by visits   | Top 5 places by visits, with counts                                              | AC-20 |
| Top places by money    | Top 5 places by spending, with sums                                              | AC-20 |
| Quiz                   | Guess your number one place by visits, then the reveal                           | AC-26 |
| The race               | How the top 5 by visits ranked month by month                                    | AC-24 |
| On repeat              | Recurring series (AC-6 detection) with their yearly cost and price changes       | AC-25 |
| Biggest day and streak | The day with the most spending; the longest run of days with no spending         | AC-22 |
| Busiest weekday        | The weekday with the most spending lines, and the busiest month by spending      | AC-23 |
| Money personality      | One of six types, with an original illustration                                  | AC-27 |
| Your year as a title   | A title filled from a template with the top places                               | AC-28 |
| Receipts               | Tap any figure to see the lines behind it and their statements' status           | AC-29 |
| Verified               | How many statements are Verified, Mismatch or Cannot verify, and what that means | AC-29 |
| Share card             | A story-sized summary image, amounts hidden by default                           | AC-31 |

**Money personality.** One type per loaded period. Each type has one feature, one threshold and a minimum amount of data. A type qualifies only when it has its minimum data and its feature is at or above its threshold. Score = feature ÷ threshold; the qualifying type with the highest score wins, ties go to the type higher in the table. When no type qualifies, the person gets **All-Rounder** ("no single habit ran your year"), so every ledger gets exactly one result. A ledger with fewer than 30 spending lines or fewer than 90 covered days gets no personality card at all: there is too little to say. The thresholds below were settled in #113 (`src/core/rewind/personality.ts`, which must change together with this table); each type is tested at its threshold (qualifies), just above (qualifies), just below (does not qualify) and below its minimum data (does not qualify).

| Type                   | Feature                                                                                                                                             | Threshold |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Creature of Habit      | Share of visits at the top 3 places                                                                                                                 | ≥ 40%     |
| Explorer               | Distinct places per 30 covered days                                                                                                                 | ≥ 8       |
| Subscription Collector | Recurring series found                                                                                                                              | ≥ 5       |
| Steady Saver           | Closing balance minus opening balance across the loaded period, in months of spending (one month = money out on spending lines × 30 ÷ covered days) | ≥ 1 month |
| Big Day Spender        | Share of spending on the 10 biggest days, with at least 60 days with spending                                                                       | ≥ 40%     |
| Weekend Spender        | Share of spending dated Saturday or Sunday (by statement date; an even week gives about 29%)                                                        | ≥ 40%     |

Creature of Habit needs at least 10 places. Steady Saver needs every statement to be a **Verified** deposit account and every boundary between them to chain (no break, no gap); then the balance change is exact, otherwise it does not qualify. It uses the balance change because transfers between the loaded statements cancel out; money moved to an account that was not loaded still lowers the balance, so the copy never tells anyone they did not save. Copy for every type is warm, says what the person did rather than what they should do, and is written in #113.

## 10. Non-functional requirements

| ID                    | Requirement                                                                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-1 Privacy         | No statement content leaves the device. No third-party requests at all. No analytics. No persistent storage of transactions                    |
| NFR-2 Correctness     | Fail closed. Unverified data is always labelled as such                                                                                        |
| NFR-3 Performance     | 12 statements processed in under 5 seconds on the CI runner; the UI never freezes for more than 200 ms                                         |
| NFR-4 Compatibility   | Current Chrome, Edge, Firefox and Safari on desktop. The minimum versions are whatever `pdfjs-dist` supports; record them in M5                |
| NFR-5 Accessibility   | Keyboard-operable; status never conveyed by colour alone; passes an automated axe check with no serious issues                                 |
| NFR-6 Maintainability | Adding a bank format requires a profile and fixtures, and no changes to the core pipeline                                                      |
| NFR-7 Supply chain    | Exact-pinned dependencies with a lockfile; fewer than 10 runtime dependencies                                                                  |
| NFR-8 Phone first     | The story works on a phone held upright at 390 px wide and on desktop, with no horizontal scroll and touch targets of at least 44 px           |
| NFR-9 Motion          | Motion uses CSS only, with no JavaScript timers (ADR-022). `prefers-reduced-motion` turns off auto-advance and large movement; tap still works |

## 11. Acceptance criteria

Stage 1 is done when AC-1 to AC-12 and AC-14 to AC-18 hold. Stage 2 adds AC-13 (one format after ADR-028). ADR-019 builds AC-13's PDF format (M5 and M6) before the rest of stage 1; the criteria themselves are unchanged apart from AC-3. The thresholds in AC-6 and AC-7 did not change in ADR-018.

| ID    | Criterion                                                                                                                                                                                                                                                                                                                                  | Verified by                                          |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| AC-1  | Every fixture (CSV and PDF) parses to exactly its golden transaction list, and every fixture that carries balances reconciles as **Verified**                                                                                                                                                                                              | Golden tests in CI                                   |
| AC-2  | Removing or altering any one transaction in a fixture flips the result to **Mismatch**: the statement's own check, or for a CSV's first and last rows the chain with the adjacent statement of the same account (ADR-025). The start of an account's earliest CSV and the end of its latest CSV cannot be checked and are labelled as such | Mutation tests and chain property tests in CI        |
| AC-3  | Synthetic CSV layouts with and without a header, one or two amount columns, with and without balances. (ADR-019 dropped the real TD and CIBC CSV fixtures: both banks offer PDF only)                                                                                                                                                      | Fixture count                                        |
| AC-4  | During an end-to-end run in a real browser, zero requests go to any origin other than the app's own, and no request carries a body                                                                                                                                                                                                         | Playwright network assertion                         |
| AC-5  | The app parses a statement with the network disabled after page load                                                                                                                                                                                                                                                                       | Playwright offline test                              |
| AC-6  | On a labelled synthetic suite of ≥ 30 scenarios, recurring detection reaches precision ≥ 0.90 and recall ≥ 0.80 for weekly, bi-weekly and monthly cadences                                                                                                                                                                                 | Unit tests with a reported confusion matrix          |
| AC-7  | On Bruce's own data, the detector finds at least 80% of the subscriptions he lists by hand beforehand                                                                                                                                                                                                                                      | Manual check recorded in `docs/internal/PROGRESS.md` |
| AC-8  | Exported CSV re-imports to an identical ledger, and a description starting with `=`, `+`, `-` or `@` is neutralised while amounts stay numeric                                                                                                                                                                                             | Unit tests                                           |
| AC-9  | 12 synthetic files (about 12 months of transactions each) process in under 5 s in CI                                                                                                                                                                                                                                                       | Playwright timing                                    |
| AC-10 | The demo loads and shows recurring charges without the user supplying a file                                                                                                                                                                                                                                                               | Playwright                                           |
| AC-11 | The deployed site sends the Content-Security-Policy defined in `docs/ARCHITECTURE.md` §8                                                                                                                                                                                                                                                   | `curl -I` check in the release checklist             |
| AC-12 | The README has a demo GIF, a supported-files table, privacy verification steps, and fixture contribution steps                                                                                                                                                                                                                             | Review                                               |

Added by ADR-018:

| ID    | Criterion                                                                                                                                                                                                                                        | Verified by                                     |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| AC-13 | Stage 2: ≥ 1 PDF statement format (TD chequing, ADR-028), backed by ≥ 3 redacted fixtures from real statements, all reconciling as **Verified**                                                                                                  | Fixture count and golden tests in CI            |
| AC-14 | The calendar file parses back to the same dates and names it was built from, and the recurring-list download matches what is on screen                                                                                                           | Unit tests and Playwright                       |
| AC-15 | At least five people outside the project tried the deployed app on their own bank export; for each, the bank, whether the import worked, whether the recurring list was right, and what they wanted next are recorded, with no financial details | Validation notes in `docs/internal/PROGRESS.md` |

ADR-038 (2026-12-18) adds a fourth source of a name, `bank`: a general meaning for the bank's own wording, from a table in the bank profile whose entries each name their source. AC-16's suite and limits are unchanged, because the suite decodes without the table.

Added by ADR-021 (2026-11-25). A **wrong** reading is a shown name that differs from the expected one, or any name on a line expected to stay unknown; a wrong reading counts worse than an unknown one, which is why AC-16's limits on wrong readings are tighter than its coverage target.

| ID    | Criterion                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Verified by                                     |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| AC-16 | FR-16. On a committed suite of ≥ 100 invented descriptions in the census mix (about 85 readable, 10 code-like, 5 processor-prefixed; never copied from a statement), each with an expected reading or `unknown`: (a) no line expected to be unknown gets a name; (b) wrong readings are at most 3% of the names shown; (c) at least 80% of the lines with an expected name get it. The test prints correct, wrong and unknown counts per source (user, brand, rule). Every reading names its source; a behaviour hint never becomes a name; a bank-code meaning is shown only from a sourced table entry. Results do not depend on input order | Unit and fast-check tests with a printed report |
| AC-17 | FR-17. The readout's totals by reading add up to the ledger's money-out and money-in totals to the cent, with unknown lines as their own visible group, never dropped; every figure from a statement that is not **Verified** is labelled; "new this period" and "unusual" are computed only from the loaded ledger (unusual: outside 7.5% or $1 of the median of at least two earlier lines with the same key)                                                                                                                                                                                                                                | fast-check partition property and unit tests    |
| AC-18 | FR-18. A label applies to every line with the same key and to no other; a downloaded label file loads back to the same labels; a malformed file is rejected with a message and changes nothing; labels and decoded readings are never written to browser storage                                                                                                                                                                                                                                                                                                                                                                               | Unit tests and Playwright                       |

Added by ADR-034 (2026-12-12) for Rewind. M10 to M12 are done when AC-19 to AC-33 hold; the engine criteria above keep holding.

| ID    | Criterion                                                                                                                                                                                                                                                                                                                                                                                                                                       | Verified by                                   |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| AC-19 | Intro and Money moved: the loaded period and statement count match the ledger; money out and money in equal the ledger's debits and credits to the cent; the spending-line count and the days with spending follow §9a; results do not depend on input order                                                                                                                                                                                    | Unit and fast-check tests                     |
| AC-20 | Top places: top 5 by visits (ties: more money, then name A to Z) and top 5 by money (ties: more visits, then name A to Z); places plus unnamed spending plus non-place lines add up to money out to the cent; no top place is unknown or a non-place; the count of unnamed lines left out is shown; fewer than five places shows what there is                                                                                                  | fast-check partition property and unit tests  |
| AC-21 | First purchase: the earliest-dated spending line at a place; on a tie, the first in ledger order; the card says it is the first at a place it could name                                                                                                                                                                                                                                                                                        | Unit tests                                    |
| AC-22 | Biggest day: the date with the largest spending sum (ties: earliest). Streak: the longest run of consecutive covered days with no spending line, never running through a day that is not covered (ties: earliest). Both cards say "by the date on your statement"                                                                                                                                                                               | Unit tests and a property test on the streak  |
| AC-23 | Busiest weekday: the weekday with the most spending lines (ties: Monday first). Busiest month: the month with the largest spending sum (ties: earliest), counting only months with a covered day; a month not fully covered is labelled as partial                                                                                                                                                                                              | Unit tests                                    |
| AC-24 | The race: for each month, the rank by visits of each of the overall top 5 places (ties: overall rank); a place with no visit that month is unranked; the card shows a change of leader when there is one                                                                                                                                                                                                                                        | Unit tests                                    |
| AC-25 | On repeat: the same series and yearly costs as the recurring list (AC-6 detection), with price changes, and the total yearly cost; a card with no series says so instead of being skipped silently                                                                                                                                                                                                                                              | Unit tests and Playwright                     |
| AC-26 | Quiz: the right answer is the number one place by visits; the other options come from the rest of the top 5; the order is shuffled deterministically from the ledger; the answer is revealed whatever is chosen; it works by keyboard and screen reader; with fewer than two places the card is left out                                                                                                                                        | Unit tests and Playwright                     |
| AC-27 | Personality: exactly one of the six §9a types or All-Rounder per ledger with enough data, and no card below the minimum; each type tested at and just above its threshold (qualifies) and just below (does not), and below its minimum data (does not); ties by table order; Steady Saver uses the balance change, not money in minus money out; the copy contains no judgement words (a tested list: wasted, overspent, bad, should, too much) | Unit tests                                    |
| AC-28 | Year title: a deterministic template filled from the top places; never names an unknown line or a non-place; a ledger with fewer than two places gets a generic title                                                                                                                                                                                                                                                                           | Unit tests                                    |
| AC-29 | Receipts and Verified: every money figure on a card opens the lines behind it with each statement's status, and those lines add up to the figure to the cent; a card whose figure uses a statement that is not **Verified** is labelled on the card; the Verified card's counts match the statements                                                                                                                                            | Unit tests and Playwright                     |
| AC-30 | Story player: tap or click, swipe, arrow keys and space (pause) work; progress segments show the position; the next card follows the CSS `animationend` event, with no JavaScript timer; with `prefers-reduced-motion` nothing advances by itself; cards are read in order by a screen reader; axe finds no serious issue; NFR-8 holds at 390 px and 1280 px                                                                                    | Playwright, axe, screenshots per state        |
| AC-31 | Share card: a 1080 × 1920 PNG drawn in the browser on a `<canvas>` and saved by a download the person starts; by default it holds names, counts and percentages and no amount; showing amounts is a visible switch that starts off every time; making it sends no request; the CSP is unchanged                                                                                                                                                 | Unit tests on the card content and Playwright |
| AC-32 | Demo: one click loads a synthetic twelve-month ledger (invented merchants only) that verifies; it has a clear number one, a race with a change of leader, a subscription with a price change, a no-spend streak, a big day and one personality; each card's value is pinned by a test; the whole story plays with no request                                                                                                                    | Unit tests and Playwright network assertion   |
| AC-33 | Twelve statements reach the first card in under 5 seconds in CI, and AC-4 and AC-5 still hold while the story plays                                                                                                                                                                                                                                                                                                                             | Playwright timing, network and offline tests  |

## 12. Top risks

| Risk                                                                                   | Likelihood | Impact                                                  | Mitigation                                                                                                        |
| -------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Not enough real statements to build and test parsers (A1, A4)                          | High       | Blocks the core                                         | M0 gate; MVP limited to formats Bruce owns; fixture tooling built early                                           |
| Real PDFs behave unlike the synthetic spike (fragmented or squashed text, hidden text) | Medium     | Schedule                                                | First real statement goes through extraction in M5, before any parser code                                        |
| Users do not trust a web page with bank statements                                     | High       | Adoption                                                | Open source, CSP, offline test, demo mode, plain-language verification steps                                      |
| Bank changes its layout                                                                | Medium     | Silent wrong output                                     | Reconciliation gate makes failures loud; header-anchored columns rather than fixed coordinates                    |
| CSV exports differ between banks, and some carry no balance (A8)                       | High       | Some imports cannot be verified; some banks unsupported | Column mapper with user confirmation; "Cannot verify" shown plainly; PDF support in stage 2                       |
| People will not download a file and drop it into a web page (A9)                       | Medium     | Adoption                                                | Per-bank download steps; demo mode; M4 validation                                                                 |
| The tool is used once and forgotten                                                    | High       | Low repeat use                                          | Calendar file and summary download give lasting value without storing data; accepted as the nature of the product |
| Scope creep into a budgeting app                                                       | Medium     | Never ships                                             | Non-goals in §4; backlog parked in `docs/internal/ROADMAP.md`                                                     |
| Fall exams and the internship search compete for time (A7)                             | High       | Slip                                                    | Hour-based milestones with a stated cut order                                                                     |

## 13. Open questions for the owner

1. **Which banks and account types do you have ≥ 3 months of PDF statements for?** Answered 2026-11-10: TD chequing and CIBC credit card.
2. How many hours a week can you commit through mid-December? Answered 2026-11-10: more than 20.
3. Licence: MIT as recommended in ADR-006, or AGPL-3.0?
4. Final project name and whether to buy a domain (optional; about $10–15 a year would be the only cost). Name answered 2026-12-12: **Rewind**. Domain and a trademark check are still open.
5. ~~**For M1:** download a CSV of transactions from TD (chequing) and from CIBC (credit card).~~ Dropped by ADR-019: both banks offer PDF statements only (owner checked 2026-11-14). Nothing is blocked on it.
6. Rewind review questions (#111), answered 2026-12-12: unnamed and non-place lines are left out of the place cards with a count shown; day-based cards say "by the date on your statement" rather than loosening thresholds; Steady Saver uses the balance change; the phone-first story moves into scope. Open: whether `taste-skill` is routed for #122 (ADR-023 process) or dropped; asked when #122 starts.
