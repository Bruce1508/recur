import { expect, test } from "@playwright/test";
import { loadSample } from "./helpers";

test("the results page does not scroll sideways at 390 px with the sample loaded", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await loadSample(page);
  await expect(page.getByTestId("readout")).toBeVisible();
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  await page.screenshot({
    path: "docs/internal/evidence/results-390.png",
    fullPage: true,
  });
});
