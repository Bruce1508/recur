import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const html = readFileSync("index.html", "utf8");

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

  test("names no other origin (CSP default-src 'none', ADR-001)", () => {
    expect(html).not.toMatch(/(?:src|href|content)="https?:\/\//);
  });
});
