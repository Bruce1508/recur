import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const html = readFileSync("index.html", "utf8");
// The deployed origin (docs/DEPLOY.md). Change it here and in index.html when a custom domain is set.
const SITE = "https://recur-67n.pages.dev";

describe("index.html", () => {
  test("has a descriptive title and meta description", () => {
    expect(html).toMatch(/<title>[^<]{20,}<\/title>/);
    expect(html).toMatch(/<meta\s+name="description"\s+content="[^"]{60,}"/);
  });

  test("names the product Rewind, not the working name", () => {
    expect(html).toMatch(/<title>Rewind/);
    expect(html).not.toMatch(/Recur\b/);
  });

  test("links a same-origin favicon", () => {
    expect(html).toMatch(/<link rel="icon"[^>]*href="\/favicon\.svg"/);
  });

  test("tells a visitor without JavaScript what is going on", () => {
    expect(html).toMatch(/<noscript>[\s\S]*JavaScript[\s\S]*<\/noscript>/);
  });

  test("names no origin but its own (CSP default-src 'none', ADR-001)", () => {
    const urls = [...html.matchAll(/(src|href|content)="(https?:\/\/[^"]*)"/g)];
    for (const [, attr, url] of urls) {
      expect(attr).toBe("content");
      expect(url === SITE || url?.startsWith(`${SITE}/`)).toBe(true);
    }
  });

  test("gives link previews an absolute image and a large card", () => {
    expect(html).toContain(
      `<meta property="og:image" content="${SITE}/social.png" />`,
    );
    expect(html).toContain(`<meta property="og:url" content="${SITE}/" />`);
    expect(html).toContain(
      '<meta name="twitter:card" content="summary_large_image" />',
    );
  });
});
