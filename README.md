<div align="center">

# Rewind

**Your year in money, as a story. Built from your bank statements, in your browser.**

**[Open Rewind: recur-67n.pages.dev](https://recur-67n.pages.dev/)**

[![CI](https://github.com/Bruce1508/recur/actions/workflows/ci.yml/badge.svg)](https://github.com/Bruce1508/recur/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Live site](https://img.shields.io/badge/live-recur--67n.pages.dev-5522fa)](https://recur-67n.pages.dev/)
![Client-only](https://img.shields.io/badge/uploads-none-brightgreen)

<img src="docs/internal/evidence/rewind-story.gif" alt="Playing the Rewind story from the sample year: top places, subscriptions, a quiz, and a money personality" width="300">

<sub>The sample year: an invented account, no real data.</sub>

</div>

Drop the PDF statements you download from TD online banking and play your year like a story: where the money went, your top places, your subscriptions and what they cost per year, a money personality, a quiz, and a share card with the amounts hidden by default. Every figure is checked against the balances printed on the statement, and you can tap a number to see the receipts behind it. Under the story it keeps one verified, merged CSV of every transaction and the list of recurring charges.

Rewind runs entirely in your browser. There is no bank login, no upload, no account, no analytics and no server. The usual alternative is to hand a bank login to a third party.

<p align="center">
  <img src="docs/internal/evidence/rewind-top-money-390.png" alt="Top places by money" width="180">
  <img src="docs/internal/evidence/rewind-receipt-390.png" alt="A receipt: the transactions behind one figure" width="180">
  <img src="docs/internal/evidence/rewind-personality-390.png" alt="The money personality card" width="180">
  <img src="docs/internal/evidence/rewind-share-390.png" alt="The share card" width="180">
</p>

## Features

- **A story of up to 13 cards.** Top places by visits and by money, a month-by-month race, your biggest day, a no-spend streak, subscriptions, a money personality, a title for your year, and a quiz. Tap or use the arrow keys.
- **Verified, not guessed.** Statements are reconciled against their own printed balances. When a check fails or cannot be made, Rewind says so instead of showing a number it cannot stand behind.
- **Receipts.** Tap any figure to see the transactions behind it.
- **A share card that hides amounts.** A 1080 x 1920 PNG, with amounts off by default.
- **After the story.** A verified CSV export, an OFX file for budgeting apps, a "where the money went" readout, and a recurring-charge list with price changes and a calendar file.
- **Works offline.** After the first visit the app loads with no network, and it can be installed like an app.
- **Private by construction.** Statement data lives in memory only and is never written to `localStorage`, `IndexedDB` or cookies. A strict Content-Security-Policy blocks other origins.

## Try it

1. Open [recur-67n.pages.dev](https://recur-67n.pages.dev/). To run it yourself instead: `npm install`, then `npm run dev`, and open the address it prints.
2. Press **Play the sample Rewind**. It plays a year of an invented account: made-up merchants and amounts.
3. Close the story. Below it stay the verification status, the readout, the recurring list and the CSV download.

![The recurring charges list that stays after the story](docs/internal/evidence/recurring-light.png)

## Supported files

| File          | Bank and account               | Status                                                                                                                                                                                                                              |
| ------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PDF statement | TD chequing                    | Supported. Twelve real statements (972 transactions) reconcile as Verified.                                                                                                                                                         |
| PDF statement | Any other bank or account type | Not supported.                                                                                                                                                                                                                      |
| CSV           | Any bank                       | Accepted by the importer and tested on synthetic layouts only (header or none, one or two amount columns, with or without a balance). A low-confidence column mapping is shown to you to confirm. Not tested on a real bank export. |

The credit-card balance direction is implemented but has not been tested on a real card statement.

Every import is checked against the file's own balances where it has them. When a check fails, or cannot be made, the app says so instead of showing a number it cannot stand behind.

## Check for yourself that nothing is uploaded

1. Open your browser's DevTools and go to the Network tab. Load the page, drop a file, and watch: after the page and its scripts load, no request is made and nothing is sent. The end-to-end test `e2e/network.spec.ts` asserts the same (no cross-origin request, no request body).
2. Load the page, switch the browser to offline (DevTools Network tab, throttling set to Offline), then drop a statement. It still parses and shows Verified. `e2e/offline-timing.spec.ts` runs this check.
3. The code is in this repository. `src/pdf/extract.ts` is the only file that reads PDFs; `src/core/` is pure TypeScript with no browser or network access. Statement data is held in memory only and is never written to `localStorage`, `IndexedDB` or cookies.
4. "Report a problem with this file" builds a masked preview locally. You read it first and download it yourself; nothing is sent.
5. Check the Content-Security-Policy the live site sends. It starts with `default-src 'none'` and names no origin but `'self'`, so the browser itself refuses a request to anywhere else:

   ```
   curl -sI https://recur-67n.pages.dev/ | grep -i content-security-policy
   ```

## How it works

PDF: `extract` reads the text with pdf.js, `normalize` rebuilds lines, `detect` picks the bank profile, `parse` reads the rows. CSV: `read`, `mapColumns`, `toStatement`. Both then go through `reconcile` (balance check), `ledger` (merge and de-duplicate), `merchant` (readable names), `recurring` (series detection) and `export`. A bank layout is data (a profile) rather than code. Details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Development

TypeScript (strict), React, Vite, `pdfjs-dist` for PDF text, Vitest with fast-check, Playwright, Biome. Money is integer cents and dates are plain `YYYY-MM-DD` strings, so there is no floating-point or timezone drift in the totals.

| Command          | What it does                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `npm run dev`    | Local dev server                                                                              |
| `npm run verify` | Typecheck, lint, unit tests, fixture privacy check and build: the merge gate                  |
| `npm run e2e`    | Playwright end-to-end tests, including the no-network, offline and accessibility (axe) checks |

CI runs `verify` on every pull request, and `main` changes only by squash-merge. At version 1.0.0 the suite has 903 unit tests and 69 end-to-end tests. See [CONTRIBUTING.md](CONTRIBUTING.md) for adding a bank layout and for the privacy rules for fixtures.

## Limitations

- TD chequing PDF statements only, and TD is the focus (ADR-030): other TD account types and TD cards are untested until someone sends a layout. Another bank needs its own profile and redacted fixtures; see [CONTRIBUTING.md](CONTRIBUTING.md).
- Two months of data cannot show a yearly charge. A large charge seen only once is listed separately as "could be yearly" and is not in the totals; the more months you drop in, the better yearly detection gets.
- Recurring detection is a heuristic. Check the list against your own statements.
- The repository is still called `recur`; the product is Rewind.

## Documentation

- Requirements: [docs/PRD.md](docs/PRD.md)
- Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Decisions: [docs/DECISIONS.md](docs/DECISIONS.md)
- Research and prior art: [docs/RESEARCH.md](docs/RESEARCH.md)
- Deployment: [docs/DEPLOY.md](docs/DEPLOY.md)
- How to download TD statements, as a static page: [public/td-statement-to-csv.html](public/td-statement-to-csv.html) (served at `/td-statement-to-csv.html`)
- Reporting a vulnerability: [SECURITY.md](SECURITY.md)
- Working notes (roadmap, progress log, screenshots): [docs/internal/](docs/internal/)

## Credits

- PDF text extraction uses [pdf.js](https://github.com/mozilla/pdf.js) (`pdfjs-dist`, Apache-2.0). CSV reading and writing use [Papa Parse](https://github.com/mholt/PapaParse) (MIT). The interface uses [React](https://react.dev) (MIT).
- Brand names for the transaction readout come from the OpenStreetMap [name-suggestion-index](https://github.com/osmlab/name-suggestion-index) (BSD 3-Clause, Copyright (c) 2018 Bryan Housel and contributors), filtered into `src/core/merchant/brands.ts` by `npm run brands:build`.

## Licence

MIT. See [LICENSE](LICENSE).
