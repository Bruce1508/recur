import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import {
  assertHashedAssets,
  buildHeadersFile,
  metaCsp,
} from "./tools/securityHeaders";
import { buildServiceWorker } from "./tools/serviceWorker";

const NOT_CACHED = new Set([
  "404.html",
  "robots.txt",
  "social.png",
  "guide.css",
  "td-statement-to-csv.html",
]);

// Dev server needs inline scripts/styles (React Refresh, HMR), so the CSP is added at build only.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "build-csp",
      apply: "build",
      transformIndexHtml: () => [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: metaCsp },
          injectTo: "head-prepend",
        },
      ],
      generateBundle(_, bundle) {
        assertHashedAssets(Object.keys(bundle));
        this.emitFile({
          type: "asset",
          fileName: "_headers",
          source: buildHeadersFile(),
        });
        const publicFiles = readdirSync("public", { withFileTypes: true })
          .filter(
            (f) =>
              f.isFile() && !f.name.startsWith(".") && !NOT_CACHED.has(f.name),
          )
          .map((f) => f.name)
          .sort();
        const urls = [
          "/",
          ...publicFiles.map((f) => `/${f}`),
          ...Object.keys(bundle)
            .filter((f) => f.startsWith("assets/"))
            .map((f) => `/${f}`),
        ].sort();
        // Hashed assets change their names with their content; the page, the CSP meta and the
        // files in public/ do not, so their bytes go into the version.
        const hash = createHash("sha256")
          .update(urls.join("\n"))
          .update(readFileSync("index.html"))
          .update(metaCsp);
        for (const f of publicFiles) hash.update(readFileSync(`public/${f}`));
        const version = hash.digest("hex").slice(0, 12);
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: buildServiceWorker(urls, version),
        });
      },
    },
  ],
  test: {
    include: ["src/**/*.test.{ts,tsx}", "tools/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/core/**/*.ts"],
      exclude: ["src/**/*.test.ts"],
      thresholds: { lines: 90 },
    },
  },
});
