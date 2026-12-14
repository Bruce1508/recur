import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { makeTextPdf } from "../tools/makePdf";

test.use({ viewport: { width: 390, height: 844 } });

const scan = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
};

const shot = (page: Page, name: string) =>
  page.screenshot({
    path: `docs/internal/evidence/first-use-${name}.png`,
    fullPage: true,
  });

test("first screen tells a TD customer what to download and why it is safe", async ({
  page,
}) => {
  await page.goto("/");
  const steps = page.getByRole("region", {
    name: "Get your TD statements in three steps",
  });
  await expect(steps.getByRole("listitem")).toHaveCount(3);
  await expect(steps).toContainText("Statements & Documents");
  const safe = page.getByRole("region", {
    name: "Why it is safe to drop them here",
  });
  await expect(safe).toContainText("Nothing is uploaded");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await shot(page, "guide");
  await scan(page);
});

test("a PDF that is not a TD chequing statement says what to check", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles({
    name: "other.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(
      makeTextPdf({
        pages: [
          { width: 612, height: 792, items: [{ str: "Hello", x: 72, y: 72 }] },
        ],
      }),
    ),
  });
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("It is not a TD chequing statement");
  await expect(alert).toContainText("credit card or savings");
  await shot(page, "not-td");
  await scan(page);
});

test("a damaged PDF says to download it again", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles({
    name: "broken.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 not really a pdf"),
  });
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("damaged or is not a PDF");
  await expect(alert).toContainText("Download it again from TD online banking");
  await expect(alert).not.toContainText("Exception");
  await shot(page, "damaged");
  await scan(page);
});

test("the TD guide page is built, readable and clean", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(new URL(r.url()).origin));
  await page.goto("/td-statement-to-csv.html");
  await expect(
    page.getByRole("heading", { level: 1, name: "TD statement to CSV" }),
  ).toBeVisible();
  await expect(page.getByText("Go to Statements & Documents.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Rewind" })).toHaveAttribute(
    "href",
    "/",
  );
  expect(new Set(requests).size).toBe(1);
  await shot(page, "guide-page");
  await scan(page);
});
