import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const rec = (page: Page) => page.getByTestId("recurring");
const row = (page: Page, name: string) =>
  rec(page).getByRole("row", { name: new RegExp(name) });

const scan = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
};

test("the sample shows its recurring charges with evidence, a price change and a total", async ({
  page,
}) => {
  await page.goto("/");
  await expect(rec(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Try with sample data" }).click();
  await expect(rec(page)).toBeVisible();
  await expect(row(page, "Streamflix")).toContainText("Monthly");
  await expect(row(page, "Streamflix")).toContainText("$18.99");
  await expect(row(page, "Streamflix")).toContainText(
    "Price changed from $16.99 to $18.99",
  );
  await expect(row(page, "Cloudbox Storage")).toContainText("$2.99");
  await expect(row(page, "Ironworks Gym")).toContainText("$49.00");
  await page.getByTestId("recurring").screenshot({
    path: "docs/internal/evidence/recurring-light.png",
  });
  await row(page, "Streamflix")
    .getByText(/charge\(s\)/)
    .click();
  await expect(row(page, "Streamflix").getByRole("listitem")).toHaveCount(12);
  await expect(row(page, "Domainhouse")).toContainText("Yearly");
  await expect(row(page, "Domainhouse")).toContainText("2026-12-30");
  await expect(rec(page)).toContainText("The files cover about 12 month(s)");
  await expect(rec(page).getByTestId("recurring-total")).toBeVisible();
  await scan(page);
});

test("a dismissed charge is hidden, can be shown again, and is never stored", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try with sample data" }).click();
  await expect(row(page, "Streamflix")).toBeVisible();
  await rec(page)
    .getByRole("button", { name: "Not recurring: Streamflix" })
    .click();
  await expect(row(page, "Streamflix")).toHaveCount(0);
  await expect(rec(page).getByTestId("recurring-hidden")).toContainText(
    "Streamflix",
  );
  const stored = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookie: document.cookie,
    dbs: (await indexedDB.databases()).length,
  }));
  expect(stored).toEqual({ local: 0, session: 0, cookie: "", dbs: 0 });
  await rec(page)
    .getByRole("button", { name: "Show again: Streamflix" })
    .click();
  await expect(row(page, "Streamflix")).toBeVisible();
});

test("dark recurring section has no accessibility violations", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.getByRole("button", { name: "Try with sample data" }).click();
  await expect(rec(page)).toBeVisible();
  await page.getByTestId("recurring").screenshot({
    path: "docs/internal/evidence/recurring-dark.png",
  });
  await scan(page);
});

test("the downloads match what is on screen, and the calendar reads back", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try with sample data" }).click();
  await rec(page)
    .getByRole("button", { name: "Not recurring: Streamflix" })
    .click();

  const csvDownload = page.waitForEvent("download");
  await rec(page)
    .getByRole("link", { name: /Download list/ })
    .click();
  const csv = readFileSync(await (await csvDownload).path(), "utf8").replace(
    "﻿",
    "",
  );
  const csvRows = csv
    .trim()
    .split("\n")
    .slice(1)
    .map((l) => l.split(",")[0]);

  const onScreen = await rec(page)
    .getByTestId("recurring-row")
    .evaluateAll((rows) =>
      rows.map(
        (r) => r.querySelector("td")?.firstChild?.textContent?.trim() ?? "",
      ),
    );
  expect(csvRows).toEqual(onScreen);
  expect(csvRows).not.toContain("Streamflix");
  expect(csv).toContain(
    "Ironworks Gym,Monthly,49.00,no,,49.00,588.00,2026-01-12,High",
  );

  const icsDownload = page.waitForEvent("download");
  await rec(page)
    .getByRole("link", { name: /Download calendar/ })
    .click();
  const ics = readFileSync(await (await icsDownload).path(), "utf8");
  expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
  expect(ics).toContain("SUMMARY:Ironworks Gym\r\n");
  expect(ics).toContain("DTSTART;VALUE=DATE:20260112\r\n");
  expect(ics).not.toContain("Streamflix");
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(onScreen.length);
});

test("printing shows the recurring list and hides the rest", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try with sample data" }).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("recurring")).toBeVisible();
  await expect(page.getByTestId("readout")).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Try with sample data" }),
  ).toBeHidden();
  await expect(page.getByRole("link", { name: /Download list/ })).toBeHidden();
});

test("a charge name with a lone surrogate still renders and its downloads exist", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const text = Blob.prototype.text;
    Blob.prototype.text = async function (this: Blob) {
      return (await text.call(this)).replaceAll("LONE", "\uD800");
    };
  });
  const csv = [
    "Date,Description,Debit,Credit,Balance",
    "2025-01-01,PAY,,1000.00,1000.00",
    "2025-01-05,GYMLONE,20.00,,980.00",
    "2025-02-05,GYMLONE,20.00,,960.00",
    "2025-03-05,GYMLONE,20.00,,940.00",
    "2025-04-05,GYMLONE,20.00,,920.00",
  ].join("\n");
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles({
    name: "a.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await expect(rec(page).getByTestId("recurring-row")).toHaveCount(1);
  await expect(
    rec(page).getByRole("link", { name: /Download list/ }),
  ).toHaveAttribute("href", /^data:text\/csv/);
  await expect(
    rec(page).getByRole("link", { name: /Download calendar/ }),
  ).toHaveAttribute("href", /^data:text\/calendar/);
});

test("a large one-off sits in a collapsed section, outside the list, the total and the calendar", async ({
  page,
}) => {
  const csv = [
    "Date,Description,Debit,Credit,Balance",
    "2025-01-01,PAY,,2000.00,2000.00",
    "2025-01-05,GYMCLUB,20.00,,1980.00",
    "2025-02-05,GYMCLUB,20.00,,1960.00",
    "2025-02-20,FURNITURE DEPOT,900.00,,1060.00",
    "2025-03-05,GYMCLUB,20.00,,1040.00",
    "2025-04-05,GYMCLUB,20.00,,1020.00",
  ].join("\n");
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles({
    name: "a.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  const mainRows = rec(page)
    .locator("table")
    .first()
    .getByTestId("recurring-row");
  await expect(mainRows).toHaveCount(1);
  await expect(mainRows).toContainText("Gym");
  await expect(rec(page).getByTestId("recurring-total")).toContainText(
    "$20.00",
  );

  const singles = rec(page).getByTestId("recurring-singles");
  await expect(singles).toBeVisible();
  await expect(singles).not.toHaveAttribute("open", "");
  await expect(singles.locator("summary").first()).toContainText(
    "Large charges seen only once (1)",
  );
  await expect(singles.getByRole("row", { name: /Furniture/i })).toBeHidden();

  await singles.locator("summary").first().focus();
  await page.keyboard.press("Enter");
  await expect(singles).toHaveAttribute("open", "");
  const single = singles.getByRole("row", { name: /Furniture/i });
  await expect(single).toContainText("Yearly?");
  await expect(single).toContainText("$900.00");
  await expect(rec(page).getByTestId("recurring-total")).toContainText(
    "$20.00",
  );
  await rec(page).screenshot({
    path: "docs/internal/evidence/recurring-singles-open.png",
  });
  await scan(page);

  const csvDownload = page.waitForEvent("download");
  await rec(page)
    .getByRole("link", { name: /Download list/ })
    .click();
  expect(readFileSync(await (await csvDownload).path(), "utf8")).not.toMatch(
    /furniture/i,
  );
  const icsDownload = page.waitForEvent("download");
  await rec(page)
    .getByRole("link", { name: /Download calendar/ })
    .click();
  const ics = readFileSync(await (await icsDownload).path(), "utf8");
  expect(ics).not.toMatch(/furniture/i);
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);

  await single.getByRole("button", { name: /Not recurring/ }).click();
  await expect(singles).toHaveCount(0);
  await expect(rec(page).getByTestId("recurring-hidden")).toContainText(
    "Furniture",
  );
});

test("when every candidate is a single charge the section does not point at a list above", async ({
  page,
}) => {
  const csv = [
    "Date,Description,Debit,Credit,Balance",
    "2025-01-01,PAY,,2000.00,2000.00",
    "2025-02-20,FURNITURE DEPOT,900.00,,1100.00",
  ].join("\n");
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles({
    name: "a.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  const singles = rec(page).getByTestId("recurring-singles");
  await expect(singles).toBeVisible();
  await singles.locator("summary").first().focus();
  await page.keyboard.press("Enter");
  await expect(singles).toContainText("may move up");
  await expect(singles).not.toContainText("list above");
  await expect(singles.getByRole("row", { name: /Furniture/i })).toContainText(
    "Yearly? (one charge so far)",
  );
});

test("the sample keeps its confirmed yearly charge in the main list", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try with sample data" }).click();
  await expect(row(page, "Domainhouse")).toContainText("Yearly");
  await expect(rec(page).getByTestId("recurring-singles")).toHaveCount(0);
});
