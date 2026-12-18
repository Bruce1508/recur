# Security policy

## Reporting a vulnerability

Please report it privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability** ([private vulnerability reporting](https://github.com/Bruce1508/recur/security/advisories/new)). Do not open a public issue for a vulnerability.

This is a solo-maintained project, so replies are best effort. A report that includes steps to reproduce is the fastest to act on.

**Never attach a real bank statement, or any real name, address, account or card number, to a report.** Use a synthetic file, or the masked preview from "Report a problem with this file", which is built in your browser.

## Supported versions

Only the latest commit on `main` is supported; it is what the live site serves. Releases are tagged for reference and get no separate fixes.

## What matters most here

Rewind is a client-only app: it has no backend, no accounts and no telemetry, and statement data never leaves the browser. The reports that matter most are ones that break that promise:

- Any way for statement data to reach another origin, or to be written to `localStorage`, `IndexedDB` or cookies.
- A way to loosen or bypass the Content-Security-Policy (see `tools/securityHeaders.ts` and `docs/DEPLOY.md`).
- Script injection through statement text or file names (statement text is rendered only through React).
- Formula injection in the CSV export.
- A PDF or CSV that makes the parser verify a statement whose numbers do not add up.

Out of scope: a statement from an unsupported bank not being read (see the supported-files table in the README), and findings that need a compromised browser or device.
