import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

const csv = [
  "Date,Description,Debit,Credit,Balance",
  "2025-01-01,ZZZ MARKER PAY,,1000.00,1000.00",
  "2025-01-02,ZZZ MARKER SHOP,4.50,,995.50",
].join("\n");

const cachedUrls = (page: import("@playwright/test").Page) =>
  page.evaluate(async () => {
    const out: { cache: string; url: string }[] = [];
    for (const name of await caches.keys())
      for (const req of await (await caches.open(name)).keys())
        out.push({ cache: name, url: req.url });
    return out;
  });

test("after one visit the app reloads and works with the network off, and its cache holds only its own files", async ({
  page,
  context,
}) => {
  const seen: { origin: string; body: boolean }[] = [];
  context.on("request", (r) =>
    seen.push({ origin: new URL(r.url()).origin, body: r.postData() !== null }),
  );
  await page.goto("/");
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);

  const before = await cachedUrls(page);
  expect(before.length).toBeGreaterThan(5);
  for (const { cache, url } of before) {
    expect(cache).toMatch(/^rewind-[a-f0-9]{12}$/);
    expect(new URL(url).origin).toBe("http://localhost:4173");
  }
  const paths = before.map((e) => new URL(e.url).pathname);
  expect(paths).toContain("/");
  expect(paths).not.toContain("/index.html");
  expect(paths.some((p) => /^\/assets\/pdf\.worker/.test(p))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: "Rewind" }),
  ).toBeVisible();
  await page.getByTestId("file-input").setInputFiles({
    name: "a.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await expect(page.getByText("Transactions (2)")).toBeVisible();
  await page.screenshot({
    path: "docs/internal/evidence/offline-install-results.png",
    fullPage: true,
  });

  const after = await cachedUrls(page);
  expect(after).toEqual(before);
  expect(JSON.stringify(after)).not.toContain("ZZZ");
  expect(seen.filter((r) => r.origin !== "http://localhost:4173")).toEqual([]);
  expect(seen.filter((r) => r.body)).toEqual([]);
});

test("the browser reads the manifest under the page's CSP", async ({
  page,
}) => {
  await page.goto("/");
  const cdp = await page.context().newCDPSession(page);
  const manifest = await cdp.send("Page.getAppManifest");
  expect(manifest.url).toBe("http://localhost:4173/manifest.webmanifest");
  expect(manifest.errors).toEqual([]);
  const data = JSON.parse(manifest.data ?? "{}") as {
    name: string;
    display: string;
    icons: { sizes: string }[];
  };
  expect(data.name).toBe("Rewind");
  expect(data.display).toBe("standalone");
  expect(data.icons.map((i) => i.sizes).sort()).toEqual(["192x192", "512x512"]);
});
