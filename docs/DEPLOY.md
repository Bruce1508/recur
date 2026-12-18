# Deploy runbook (Cloudflare Pages)

Mechanism: Cloudflare Pages Git integration builds and serves `main`. No deploy step in CI, and no account, token or secret lives in this repo. `dist/_headers` is generated at build from the same source as the `<meta>` CSP (`tools/securityHeaders.ts`).

**Live since 2026-12-18:** https://recur-67n.pages.dev (Pages project `recur`, production branch `main`). All checks below passed on that day; the results are in the session log of `docs/internal/PROGRESS.md`.

## One-time setup (owner, in the Cloudflare dashboard)

1. Workers & Pages, Create, Pages, Connect to Git, select `Bruce1508/recur`.
2. Production branch: `main`. Framework preset: none.
3. Build command: `npm run build`. Build output directory: `dist`.
4. Environment variable (build): `NODE_VERSION` = `24` (`package.json` engines require `>=24`; CI uses 24; Pages defaults to an older Node).

## After the first deploy

Replace `<site>` with the `*.pages.dev` or custom domain.

```
curl -sI https://<site>/ | grep -i -E 'content-security-policy|x-content-type-options|referrer-policy|permissions-policy|cross-origin-opener-policy|cache-control'
curl -sI https://<site>/assets/<any-hashed-file>.js | grep -i cache-control
curl -s -o /dev/null -w '%{http_code}\n' https://<site>/assets/does-not-exist.js
curl -s https://<site>/_headers | grep -c 'Content-Security-Policy'
```

Expect:

- `content-security-policy` equal to ARCHITECTURE section 8, ending in `frame-ancestors 'none'`
- `x-content-type-options: nosniff`
- `referrer-policy: no-referrer`
- `permissions-policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- `cross-origin-opener-policy: same-origin`
- HTML: `cache-control: public, max-age=0, must-revalidate` (Pages default, no override)
- `/assets/*`: `cache-control: public, max-age=31536000, immutable`
- a missing asset returns 404 (a 200 means the SPA fallback is active: check that `404.html` was deployed, otherwise an old tab's missing chunk would be cached as HTML for a year)
- `_headers` itself is not served: the `grep -c` prints `0`
- the HTML response's `cache-control` does not contain `immutable`
- `/sw.js`: `cache-control: no-cache` (not the immutable `/assets/*` rule)
- `/index.html` answers 308 to `/` (so the worker's offline fallback is the page at `/`)

When the domain changes, update the origin in `index.html` (`og:url`, `og:image`), `tools/indexHtml.test.ts` and the README.

## AC-11

Compare the `content-security-policy` value from the first curl with the code block in `docs/ARCHITECTURE.md` section 8 directive by directive (order may differ). Also check it matches the `<meta http-equiv="Content-Security-Policy">` in the page source, plus `frame-ancestors 'none'`.

## No third-party requests

Open the live site, DevTools, Network, reload with cache disabled, then drop a file. Every row must show the site's own origin (the filter `-domain:<site>` must list nothing) and there must be no POST requests. Console must show no CSP violation.

## Rollback

Workers & Pages, the project, Deployments, pick the last good production deployment, Rollback to this deployment (or redeploy it). Re-run the curl checks.

## Syntax source

Cloudflare Pages `_headers` rules: https://developers.cloudflare.com/pages/configuration/headers/ (max 100 rules, 2,000 characters per line, file is parsed and not served).
