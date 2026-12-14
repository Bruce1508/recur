import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loadSample } from "./helpers";

test("the first screen says Rewind and offers the sample year", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page).toHaveTitle(/^Rewind/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rewind");
  await expect(
    page.getByRole("button", { name: "Play the sample Rewind" }),
  ).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.screenshot({
    path: "docs/internal/evidence/first-screen-rewind-390.png",
  });
});

test("the first screen at 1440 px, and your own file lands on results with the story closed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.screenshot({
    path: "docs/internal/evidence/first-screen-rewind-1440.png",
  });
  await page.getByTestId("file-input").setInputFiles({
    name: "own.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Date,Description,Debit,Credit,Balance\n2025-01-01,PAY,,1000.00,1000.00\n2025-01-02,COFFEE,4.50,,995.50\n",
    ),
  });
  await expect(
    page.getByRole("button", { name: "Play your Rewind" }),
  ).toBeVisible();
  await expect(page.getByTestId("story")).toHaveCount(0);
});

test("after the sample, removing it and loading your own file does not reopen the story", async ({
  page,
}) => {
  await page.goto("/");
  await loadSample(page);
  await page.getByRole("button", { name: "Remove file" }).click();
  await page.getByTestId("file-input").setInputFiles({
    name: "own.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Date,Description,Debit,Credit,Balance\n2025-01-01,PAY,,1000.00,1000.00\n2025-01-02,COFFEE,4.50,,995.50\n",
    ),
  });
  await expect(
    page.getByRole("button", { name: "Play your Rewind" }),
  ).toBeVisible();
  await expect(page.getByTestId("story")).toHaveCount(0);
});
