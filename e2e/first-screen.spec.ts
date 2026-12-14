import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the first screen says Rewind and offers the sample year", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page).toHaveTitle(/^Rewind/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rewind");
  await expect(
    page.getByRole("button", { name: "Try with sample data" }),
  ).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.screenshot({
    path: "docs/internal/evidence/first-screen-rewind-390.png",
  });
});
