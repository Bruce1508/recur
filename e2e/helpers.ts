import { expect, type Page } from "@playwright/test";

/** Loads the sample from the first screen, then closes the story that opens, leaving the results page. */
export const loadSample = async (page: Page) => {
  await page.getByRole("button", { name: "Play the sample Rewind" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByTestId("story")).toHaveCount(0);
};
