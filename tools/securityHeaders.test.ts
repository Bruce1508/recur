import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  assertHashedAssets,
  buildHeadersFile,
  cspDirectives,
  headerCsp,
  metaCsp,
} from "./securityHeaders";

const text = buildHeadersFile();
const cspLine =
  text.split("\n").find((l) => l.includes("Content-Security-Policy:")) ?? "";

describe("buildHeadersFile", () => {
  it("emits every directive of the single source in the CSP header", () => {
    for (const d of cspDirectives) expect(cspLine).toContain(d);
  });

  it("adds frame-ancestors 'none', which the meta policy omits", () => {
    expect(cspLine).toContain("frame-ancestors 'none'");
    expect(metaCsp).not.toContain("frame-ancestors");
    expect(headerCsp).toBe(`${metaCsp}; frame-ancestors 'none'`);
  });

  it("never loosens the policy", () => {
    expect(headerCsp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
  });

  it("sets the other security headers and caches only hashed assets", () => {
    expect(text).toContain("X-Content-Type-Options: nosniff");
    expect(text).toContain("Referrer-Policy: no-referrer");
    expect(text).toContain("Cross-Origin-Opener-Policy: same-origin");
    for (const p of ["camera", "microphone", "geolocation", "payment", "usb"]) {
      expect(text).toContain(`${p}=()`);
    }
    expect(text).toContain(
      "/assets/*\n  Cache-Control: public, max-age=31536000, immutable",
    );
    expect(text).toContain("/sw.js\n  Cache-Control: no-cache");
    expect(text.match(/Cache-Control/g)).toHaveLength(2);
    expect(text).toContain("manifest-src 'self'");
  });

  it("stays within Cloudflare Pages limits", () => {
    expect(text.split("\n").every((l) => l.length <= 2000)).toBe(true);
    expect(text.match(/^\S/gm)?.length ?? 0).toBeLessThanOrEqual(100);
  });

  it("rejects an unhashed file under assets/", () => {
    expect(() =>
      assertHashedAssets(["assets/index-B5Yc7dP4.js", "index.html"]),
    ).not.toThrow();
    expect(() => assertHashedAssets(["assets/logo.png"])).toThrow(
      /content hash/,
    );
  });

  it("ships a 404 page with no inline script or style, so missing assets are not answered with the app", () => {
    const html = readFileSync("public/404.html", "utf8");
    expect(html).not.toMatch(/<script|<style|style=|\son[a-z]+=/i);
  });
});
