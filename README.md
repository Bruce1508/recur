# Recur (working name)

[![CI](https://github.com/Bruce1508/recur/actions/workflows/ci.yml/badge.svg)](https://github.com/Bruce1508/recur/actions/workflows/ci.yml)

Recur is built first for TD. It turns the TD chequing PDF statements you download from online banking into a list of the recurring charges you are paying, what each costs per year, and one verified, merged CSV of every transaction. It exists because most people cannot say what they pay for every month, and the usual answer is to hand a bank login to a third party. Recur runs entirely in your browser: no bank login, no upload, no account.

![Loading the sample data and opening a recurring charge](docs/internal/evidence/demo.gif)

![The recurring charges list](docs/internal/evidence/recurring-light.png)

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
- "Recur" is a working name and will change.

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
