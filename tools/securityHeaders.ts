export const cspDirectives = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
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
  ].join("\n")}\n`;
}
