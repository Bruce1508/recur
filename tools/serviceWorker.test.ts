import { describe, expect, test } from "vitest";
import { buildServiceWorker } from "./serviceWorker";

const VERSION = "0123456789abcdef";

describe("buildServiceWorker", () => {
  test("names the cache for the build and lists the files it keeps", () => {
    const js = buildServiceWorker(["/", "/assets/a-12345678.js"], VERSION);
    expect(js).toContain(`rewind-${VERSION}`);
    expect(js).toContain('["/","/assets/a-12345678.js"]');
  });

  test("only answers same-origin GET requests, and never stores a response it fetched", () => {
    const js = buildServiceWorker(["/"], VERSION);
    expect(js).toContain('request.method !== "GET"');
    expect(js).toContain("url.origin !== self.location.origin");
    expect(js).not.toMatch(/cache\.put|\.put\(/);
  });

  test("falls back to the cached page at / when offline, not to a redirected /index.html", () => {
    const js = buildServiceWorker(["/"], VERSION);
    expect(js).toContain('caches.match("/")');
    expect(js).not.toContain("/index.html");
  });

  test("deletes the caches of older builds when it activates", () => {
    expect(buildServiceWorker(["/"], VERSION)).toContain("caches.delete(k)");
  });

  test.each([
    "https://example.com/x.js",
    "//example.com/x.js",
    "assets/x.js",
    "/a:b",
    "/a\\b",
    "/\t/evil.com",
    "/\n/evil.example",
    "/\r/evil.example",
    " /x",
  ])("refuses %s: only same-origin paths may be cached", (u) => {
    expect(() => buildServiceWorker([u], VERSION)).toThrow(/same-origin/);
  });

  test("refuses a cache version that is not a hex build hash", () => {
    expect(() => buildServiceWorker(["/"], 'x"; evil()')).toThrow(/hex/);
  });
});
