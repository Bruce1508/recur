export const cspDirectives = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
];

export const metaCsp = cspDirectives.join("; ");

export const headerCsp = [...cspDirectives, "frame-ancestors 'none'"].join(
  "; ",
);

export function buildHeadersFile(): string {
  return `${[
    "/*",
    `  Content-Security-Policy: ${headerCsp}`,
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: no-referrer",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "  Cross-Origin-Opener-Policy: same-origin",
    "",
    "/assets/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
    "/sw.js",
    "  Cache-Control: no-cache",
  ].join("\n")}\n`;
}

const HASHED = /-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/;

export function assertHashedAssets(fileNames: readonly string[]): void {
  const bad = fileNames.filter(
    (f) => f.startsWith("assets/") && !HASHED.test(f),
  );
  if (bad.length > 0)
    throw new Error(
      `Files under assets/ get a one-year immutable cache and must have a content hash in the name: ${bad.join(", ")}`,
    );
}
