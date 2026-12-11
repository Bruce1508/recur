# Contributing

The most useful contribution is support for another bank's statement layout. A layout is data: a profile plus fixtures. Adding one must not require changes to `src/core/parse/` or `src/core/reconcile.ts`.

## Privacy first

Real statements never enter this repository. The repository may hold synthetic files only. `npm run fixtures:check` fails on any PDF outside `fixtures/synthetic/` or `src/demo/`, and on any run of nine or more digits in a fixture. Never put a real name, address, account or card number, merchant name or amount from your own statements in code, tests, docs, issues or commit messages.

## Adding a bank layout

1. Open an issue first, naming the bank and account type.
2. Learn the layout without sharing the statement. In the app, drop your PDF and choose "Report a problem with this file". It shows a masked preview built in your browser: dates, amounts and column labels are kept, all other text keeps only its shape. Read it, then download it and attach it to the issue yourself. Nothing is sent automatically. You can also run `npm run pdf:dump -- /abs/path/statement.pdf` locally for the same masked layout.
3. Add a profile in `src/core/profiles/` (see `tdChequing.ts` and the `BankProfile` type in `types.ts`) and register it in `src/core/profiles/index.ts`. Patterns match text, never coordinates.
4. Add redacted fixtures under `fixtures/<bank>/<kind>/<name>/` with the expected transactions. For a CSV, `npm run fixture:dump -- /abs/path/export.csv --bank <b> --kind <k> --name <n>` builds a redacted fixture locally; read the output before committing. Tests must show the exact transaction list, reconciliation `verified`, and that removing one row gives `mismatch`.
5. Run `npm run fixtures:check`.

## Commands

- `npm run dev`: local dev server
- `npm run verify`: typecheck, lint, test, fixture check and build; the merge gate
- `npm run e2e`: Playwright tests

## Rules that matter

- TypeScript strict: no `any`, and no non-null `!` without a comment saying why it is safe.
- Money is integer cents. Dates are `YYYY-MM-DD` strings handled by `src/core/plainDate.ts`, not `Date`.
- `src/core/` is pure: no DOM, no `pdfjs-dist`, no imports from `src/pdf/` or `src/ui/`. Only `src/pdf/extract.ts` imports `pdfjs-dist`.
- No `useEffect` and no timers in product code; the lint rules explain the alternative.
- Parsing and reconciliation fail closed: return `mismatch` or `unverifiable`, never guess.
- No new dependency without approval; pin exact versions. No analytics, remote fonts, CDN scripts or requests to another origin.
- New logic in `src/core/` comes with tests in the same change. Never weaken or skip a failing test.

## How this repository is developed

The project is built with an AI coding assistant working through pull requests, under rules a person wrote and reviews. `CLAUDE.md` and `.claude/` hold those rules: a guard hook that blocks pushes to `main`, force pushes and unapproved dependencies, a separate `reviewer` agent that must approve every pull request, and a skill that fixes the order of work. Decisions are recorded in [docs/DECISIONS.md](docs/DECISIONS.md). The running log, roadmap and test screenshots live in [docs/internal/](docs/internal/). You do not need any of this to contribute: the commands above and `npm run verify` are enough.
