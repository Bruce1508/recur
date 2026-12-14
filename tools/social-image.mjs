import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const font = (file) =>
  `data:font/woff2;base64,${readFileSync(`src/assets/fonts/${file}`).toString("base64")}`;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:N;font-weight:900;src:url(${font("nunito-sans-latin-900-normal.woff2")})}
@font-face{font-family:D;font-weight:500;src:url(${font("dm-sans-latin-500-normal.woff2")})}
body{margin:0;width:1200px;height:630px;background:#5522fa;color:#f9f7f5;font-family:D;display:flex;flex-direction:column;justify-content:center;padding:0 90px;box-sizing:border-box}
h1{font:900 190px/1 N;margin:0;letter-spacing:-6px}
p{font-size:42px;margin:24px 0 0;max-width:900px}
.chips{display:flex;gap:16px;margin-top:44px;font-size:28px}
.chips span{background:#f9f7f5;color:#231c33;border-radius:999px;padding:10px 26px}
</style><h1>Rewind</h1><p>Your year in money, as a story.</p>
<div class="chips"><span>Every figure verified</span><span>Nothing uploaded</span></div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
writeFileSync("public/social.png", await page.screenshot());
await browser.close();
