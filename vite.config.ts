import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import {
  assertHashedAssets,
  buildHeadersFile,
  metaCsp,
} from "./tools/securityHeaders";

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
