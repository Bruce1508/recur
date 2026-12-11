import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { makeTextPdf } from "../tools/makePdf";
import { makeTdStatement } from "../tools/makeTdStatement";

// Invented data, generated in memory (ADR-016).
const tdPdf = makeTextPdf(
  makeTdStatement({
    period: "SEP 01/25 - OCT 01/25",
    opening: 100000,
    days: [
      { date: "SEP02", rows: [{ desc: "FAKE COFFEE", cents: -450 }] },
      { date: "SEP03", rows: [{ desc: "ACME PAYROLL", cents: 250000 }] },
    ],
  }).pdf,
);
const unknownPdf = makeTextPdf({
  pages: [
    {
      width: 612,
      height: 792,
      items: [
        { str: "Hello Jane", x: 72, y: 72 },
        { str: "12.30", x: 72, y: 90 },
      ],
    },
  ],
});

const blankPdf = makeTextPdf({
  pages: [{ width: 612, height: 792, items: [] }],
});

const pdf = (name: string, bytes: Uint8Array) => ({
  name,
  mimeType: "application/pdf",
  buffer: Buffer.from(bytes),
});

function watchRequests(page: Page) {
  const origin = "http://localhost:4173";
  const offenders: string[] = [];
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.protocol === "data:") return;
    if (url.origin !== origin || req.postData() !== null)
      offenders.push(req.url());
  });
  return offenders;
}

const REPORT = /Report a problem with this file/;

test("a PDF that reads can be reported: masked preview, same download, nothing sent", async ({
  page,
}) => {
  const offenders = watchRequests(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles(pdf("td.pdf", tdPdf));
  await expect(page.getByText("Transactions (2)")).toBeVisible();
  await expect(page.getByTestId("report-panel")).toHaveCount(0);

  await page.getByRole("button", { name: REPORT }).click();
  const preview = page.getByTestId("report-preview");
  await expect(preview).toBeVisible();
  await expect(preview).toContainText("4.50");
  await expect(preview).toContainText("SEP02");
  await expect(preview).not.toContainText("FAKE COFFEE");
  await expect(preview).not.toContainText("ACME");
  await expect(preview).toContainText("XXXX XXXXXX");
  await page.getByTestId("report-panel").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: "docs/internal/evidence/report-preview.png",
    fullPage: true,
  });

  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`,
      ),
    ).toEqual([]);
  }
  await page.emulateMedia({ colorScheme: "light" });

  const shown = (await preview.textContent()) ?? "";
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download report" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("recur-report.layout.json");
  const saved = await readFile(await download.path(), "utf8");
  expect(saved.trimEnd()).toBe(shown.trimEnd());
  expect(JSON.parse(saved).pages[0].items.length).toBeGreaterThan(0);
  expect(saved).not.toContain("FAKE COFFEE");

  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByTestId("report-panel")).toHaveCount(0);
  await expect(page.getByRole("button", { name: REPORT })).toBeFocused();
  expect(offenders).toEqual([]);
});

test("removing the file closes its report", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles(pdf("td.pdf", tdPdf));
  await page.getByRole("button", { name: REPORT }).click();
  await expect(page.getByTestId("report-panel")).toBeVisible();
  await page.getByRole("button", { name: "Remove file" }).click();
  await expect(page.getByTestId("report-panel")).toHaveCount(0);
});

test("a PDF that extracts but is not supported can still be reported", async ({
  page,
}) => {
  const offenders = watchRequests(page);
  await page.goto("/");
  await page
    .getByTestId("file-input")
    .setInputFiles(pdf("other.pdf", unknownPdf));
  await expect(page.getByRole("alert")).toContainText("unsupported format");
  await page.getByRole("button", { name: REPORT }).click();
  const preview = page.getByTestId("report-preview");
  await expect(preview).toContainText("12.30");
  await expect(preview).toContainText("Xxxxx Xxxx");
  await expect(preview).not.toContainText("Hello");
  expect(offenders).toEqual([]);
});

test("a CSV file has no report button", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles({
    name: "a.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Date,Description,Debit,Credit,Balance\n2025-01-01,PAY,,1000.00,1000.00\n",
    ),
  });
  await expect(page.getByText("Remove file")).toBeVisible();
  await expect(page.getByRole("button", { name: REPORT })).toHaveCount(0);
});

test("a PDF with no text layer is refused a report, and Close returns focus", async ({
  page,
}) => {
  const offenders = watchRequests(page);
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles(pdf("scan.pdf", blankPdf));
  const open = page.getByRole("button", { name: REPORT });
  await open.click();
  const panel = page.getByTestId("report-panel");
  await expect(panel).toContainText("A report cannot be made from this file");
  await expect(panel).toContainText("no text layer");
  await expect(page.getByTestId("report-preview")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Download report" })).toHaveCount(
    0,
  );
  await panel.getByRole("button", { name: "Close" }).click();
  await expect(panel).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(offenders).toEqual([]);
});
