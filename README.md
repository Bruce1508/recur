# Rewind

[![CI](https://github.com/Bruce1508/recur/actions/workflows/ci.yml/badge.svg)](https://github.com/Bruce1508/recur/actions/workflows/ci.yml)

Rewind turns the TD chequing PDF statements you download from online banking into a year-in-review you play like a story: where the money went, your top places, your subscriptions and what they cost per year, a money personality, a quiz, and a share card with the amounts hidden by default. Every figure is checked against the balances printed on the statement, and you can tap a number to see the receipts behind it. Underneath it keeps one verified, merged CSV of every transaction and the list of recurring charges.

It runs entirely in your browser: no bank login, no upload, no account. The usual alternative is to hand a bank login to a third party.

![Playing the Rewind story from the sample year](docs/internal/evidence/rewind-intro-desktop.png)

## Try the demo

1. `npm install`, then `npm run dev`, and open the address it prints.
2. Press **Try with sample data**. It loads a year of an invented account: made-up merchants and amounts, nothing from a real statement.
3. Press **Play your Rewind**. Tap or use the arrow keys to move through the cards; the last card is the share card.
4. Below the story stay the verification status, the readout, the recurring list and the CSV download.

![The recurring charges list that stays after the story](docs/internal/evidence/recurring-light.png)

## Supported files

| File          | Bank and account               | Status                                                                                                                                                                                                                              |
| ------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PDF statement | TD chequing                    | Supported. Two real statements reconcile as Verified.                                                                                                                                                                               |
| PDF statement | Any other bank or account type | Not supported.                                                                                                                                                                                                                      |
| CSV           | Any bank                       | Accepted by the importer and tested on synthetic layouts only (header or none, one or two amount columns, with or without a balance). A low-confidence column mapping is shown to you to confirm. Not tested on a real bank export. |

The credit-card balance direction is implemented but has not been tested on a real card statement.

Every import is checked against the file's own balances where it has them. When a check fails, or cannot be made, the app says so instead of showing a number it cannot stand behind.

## Check for yourself that nothing is uploaded

1. Open your browser's DevTools and go to the Network tab. Load the page, drop a file, and watch: after the page and its scripts load, no request is made and nothing is sent. The end-to-end test `e2e/network.spec.ts` asserts the same (no cross-origin request, no request body).
2. Load the page, switch the browser to offline (DevTools Network tab, throttling set to Offline), then drop a statement. It still parses and shows Verified. `e2e/offline-timing.spec.ts` runs this check.
3. The code is in this repository. `src/pdf/extract.ts` is the only file that reads PDFs; `src/core/` is pure TypeScript with no browser or network access. Statement data is held in memory only and is never written to `localStorage`, `IndexedDB` or cookies.
4. "Report a problem with this file" builds a masked preview locally. You read it first and download it yourself; nothing is sent.

## How it works

PDF: `extract` reads the text with pdf.js, `normalize` rebuilds lines, `detect` picks the bank profile, `parse` reads the rows. CSV: `read`, `mapColumns`, `toStatement`. Both then go through `reconcile` (balance check), `ledger` (merge and de-duplicate), `merchant` (readable names), `recurring` (series detection) and `export`. A bank layout is data (a profile) rather than code. Details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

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
- Working notes (roadmap, progress log, screenshots): [docs/internal/](docs/internal/)

## Credits

- PDF text extraction uses [pdf.js](https://github.com/mozilla/pdf.js) (`pdfjs-dist`, Apache-2.0). CSV reading and writing use [Papa Parse](https://github.com/mholt/PapaParse) (MIT). The interface uses [React](https://react.dev) (MIT).
- Brand names for the transaction readout come from the OpenStreetMap [name-suggestion-index](https://github.com/osmlab/name-suggestion-index) (BSD 3-Clause, Copyright (c) 2018 Bryan Housel and contributors), filtered into `src/core/merchant/brands.ts` by `npm run brands:build`.

## Licence

MIT. See [LICENSE](LICENSE).
