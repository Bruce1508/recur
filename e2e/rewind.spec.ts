import { readFileSync, writeFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const EVIDENCE = "docs/internal/evidence";

const watchRequests = (page: Page) => {
  const offenders: string[] = [];
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.protocol === "data:") return;
    if (url.origin !== "http://localhost:4173" || req.postData() !== null)
      offenders.push(req.url());
  });
  return offenders;
};

const openStory = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Play the sample Rewind" }).click();
  await expect(page.getByTestId("story")).toBeVisible();
};

const story = (page: Page) => page.getByTestId("story");

/** Steps with the arrow key until the summary, so adding a card does not change these tests. */
const toSummary = async (page: Page) => {
  for (let i = 0; i < 40; i++) {
    if (await card(page, "Summary").isVisible()) return;
    await page.keyboard.press("ArrowRight");
  }
  throw new Error("the summary never came");
};
const lastCard = /^Card (\d+) of \1$/;
const QUIZ = "Quiz: your number one place";
const toQuiz = async (page: Page) => {
  for (let i = 0; i < 10; i++) {
    if (await card(page, QUIZ).isVisible()) return card(page, QUIZ);
    await page.keyboard.press("ArrowRight");
  }
  throw new Error("no quiz card");
};
const card = (page: Page, name: string) =>
  story(page).getByRole("region", { name });

const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
};

test.describe("at 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("keys move, pause, leave to the summary and close; nothing is sent", async ({
    page,
  }) => {
    const offenders = watchRequests(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openStory(page);
    await expect(card(page, "Your Rewind")).toContainText(
      "January 1, 2025 to December 30, 2025",
    );
    await expect(
      story(page).getByRole("list", { name: /^Card 1 of \d+$/ }),
    ).toBeVisible();
    expect(
      await story(page).evaluate(
        (d) => d.scrollWidth <= d.clientWidth && d.clientWidth === 390,
      ),
    ).toBe(true);
    await axe(page);
    await page.screenshot({ path: `${EVIDENCE}/rewind-intro-390.png` });

    await page.keyboard.press("ArrowRight");
    await expect(card(page, "Your first purchase")).toContainText(
      "Bayview Bakery",
    );
    await page.keyboard.press("ArrowLeft");
    await expect(card(page, "Your Rewind")).toBeVisible();
    await page.keyboard.press("ArrowRight");

    await page.keyboard.press(" ");
    await expect(
      story(page).getByRole("button", { name: "Play" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("story-progress")).toHaveCSS(
      "animation-play-state",
      "paused",
    );
    await page.screenshot({ path: `${EVIDENCE}/rewind-paused-390.png` });
    await page.keyboard.press(" ");
    await expect(
      story(page).getByRole("button", { name: "Pause" }),
    ).toHaveAttribute("aria-pressed", "false");

    await page.keyboard.press("ArrowRight");
    await expect(card(page, "Money moved")).toContainText("went out");
    await page.screenshot({ path: `${EVIDENCE}/rewind-money-390.png` });

    const out = card(page, "Money moved")
      .getByRole("button", {
        name: /went out|show the lines/,
      })
      .first();
    await out.focus();
    await page.keyboard.press("Enter");
    await expect(out).toHaveAttribute("aria-expanded", "true");
    const receipt = card(page, "Money moved").locator("[data-receipt]");
    await expect(receipt).toContainText(/lines, total \$/);
    await expect(receipt).toContainText("CORNER CAFE");
    await axe(page);
    await page.screenshot({ path: `${EVIDENCE}/rewind-receipt-390.png` });
    await page.keyboard.press("Enter");
    await expect(receipt).toHaveCount(0);

    await page.keyboard.press("ArrowRight");
    await expect(card(page, QUIZ)).toBeVisible();
    await page.keyboard.press("ArrowRight");
    const visits = card(page, "Your top places");
    await expect(visits.getByRole("listitem")).toHaveCount(5);
    await expect(visits.getByRole("listitem").first()).toContainText(
      "Corner Cafe",
    );
    await expect(visits).not.toContainText("couldn't name");
    await axe(page);
    await page.screenshot({ path: `${EVIDENCE}/rewind-top-visits-390.png` });

    await page.keyboard.press("ArrowRight");
    const money = card(page, "Where the money went");
    await expect(money.getByRole("listitem")).toHaveCount(5);
    await expect(money).toContainText("Verified against the statement");
    await page.screenshot({ path: `${EVIDENCE}/rewind-top-money-390.png` });

    await page.keyboard.press("ArrowRight");
    const race = card(page, "The race");
    await expect(race).toContainText("Bayview Bakery led in January.");
    await expect(race).toContainText("Corner Cafe took the lead in");
    await expect(race.getByRole("table")).toBeVisible();
    await expect(race.getByRole("rowheader")).toHaveCount(5);
    await axe(page);
    await page.screenshot({ path: `${EVIDENCE}/rewind-race-390.png` });

    await page.keyboard.press("ArrowRight");
    const repeat = card(page, "On repeat");
    await expect(repeat).toContainText("4 charges on repeat");
    await expect(repeat).toContainText(
      "Price went from $16.99 to $18.99 on July 5, 2025",
    );
    await page.screenshot({ path: `${EVIDENCE}/rewind-repeat-390.png` });

    await page.keyboard.press("ArrowRight");
    const days = card(page, "Your biggest day and your quiet stretch");
    await expect(days).toContainText("November 28, 2025");
    await expect(days).toContainText("19 days without spending");
    await expect(days).toContainText("July 13, 2025 to July 31, 2025");
    await page.screenshot({ path: `${EVIDENCE}/rewind-days-390.png` });

    await page.keyboard.press("ArrowRight");
    const week = card(page, "Your busiest times");
    await expect(week).toContainText("Your busiest month");
    await page.screenshot({ path: `${EVIDENCE}/rewind-week-390.png` });

    await page.keyboard.press("ArrowRight");
    const verified = card(page, "Checked against your statements");
    await expect(verified).toContainText("1 of 1 statement Verified");
    await page.screenshot({ path: `${EVIDENCE}/rewind-verified-390.png` });

    await page.keyboard.press("ArrowRight");
    const personality = card(page, "Your money personality");
    await expect(personality).toContainText("Creature of Habit");
    await expect(personality.getByRole("img")).toHaveAccessibleName(
      /coffee cup/,
    );
    await page.screenshot({ path: `${EVIDENCE}/rewind-personality-390.png` });

    await page.keyboard.press("ArrowRight");
    await expect(card(page, "Your year as a title")).toContainText(
      "Corner Cafe",
    );
    await axe(page);
    await page.screenshot({ path: `${EVIDENCE}/rewind-title-390.png` });

    await page.keyboard.press("Escape");
    await expect(card(page, "Summary")).toContainText("That was your year.");
    await axe(page);
    await page.screenshot({ path: `${EVIDENCE}/rewind-summary-390.png` });
    await page.keyboard.press("Escape");
    await expect(story(page)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Play your Rewind" }),
    ).toBeFocused();
    expect(offenders).toEqual([]);
  });

  test("tap, swipe and the buttons move through the story; the summary plays again or closes", async ({
    page,
  }) => {
    await openStory(page);
    const area = page.getByTestId("story-card");
    const box = await area.boundingBox();
    if (!box) throw new Error("no card box");
    const y = box.y + box.height / 2;

    await area.click({ position: { x: box.width * 0.8, y: box.height / 2 } });
    await expect(card(page, "Your first purchase")).toBeVisible();
    await area.click({ position: { x: box.width * 0.1, y: box.height / 2 } });
    await expect(card(page, "Your Rewind")).toBeVisible();

    await page.mouse.move(box.x + box.width * 0.8, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, y, { steps: 5 });
    await page.mouse.up();
    await expect(card(page, "Your first purchase")).toBeVisible();
    await page.mouse.move(box.x + box.width * 0.2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, y, { steps: 5 });
    await page.mouse.up();
    await expect(card(page, "Your Rewind")).toBeVisible();

    await story(page).getByRole("button", { name: "Next" }).click();
    await story(page).getByRole("button", { name: "Next" }).click();
    await expect(card(page, "Money moved")).toBeVisible();
    await story(page).getByRole("button", { name: "Back" }).click();
    await expect(card(page, "Your first purchase")).toBeVisible();
    await toSummary(page);
    await page.keyboard.press("ArrowLeft");
    await expect(
      story(page).getByRole("list", { name: lastCard }),
    ).toBeVisible();
    await story(page).getByRole("button", { name: "Next" }).click();
    await page.keyboard.press("ArrowRight");
    await expect(card(page, "Summary")).toBeVisible();

    await story(page).getByRole("button", { name: "Watch again" }).click();
    await expect(card(page, "Your Rewind")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(card(page, "Your first purchase")).toBeVisible();
    await story(page).getByRole("button", { name: "Close" }).click();
    await expect(story(page)).toHaveCount(0);
  });
});

test("a card moves on by itself when its progress ends, unless motion is reduced", async ({
  page,
}) => {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () =>
      document.documentElement.style.setProperty("--story-duration", "1s"),
    );
  });
  await openStory(page);
  await expect(card(page, "Your first purchase")).toBeVisible();
  await expect(card(page, "Money moved")).toBeVisible();
  await expect(card(page, QUIZ)).toBeVisible();
  await expect(page.getByTestId("story-progress")).toHaveCount(0);
  await card(page, QUIZ)
    .getByRole("button", { name: "Skip and show me" })
    .click();
  await page.keyboard.press("ArrowRight");
  await expect(card(page, "Summary")).toBeVisible({ timeout: 30_000 });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await story(page).getByRole("button", { name: "Watch again" }).click();
  await expect(card(page, "Your Rewind")).toBeVisible();
  await expect(page.getByTestId("story-progress")).toHaveCSS(
    "animation-name",
    "none",
  );
});

test("the story fills a desktop window and stays readable", async ({
  page,
}) => {
  const offenders = watchRequests(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openStory(page);
  await page.screenshot({ path: `${EVIDENCE}/rewind-intro-desktop.png` });
  await axe(page);
  const seen: string[] = [];
  for (let i = 0; i < 40; i++) {
    if (await card(page, "Summary").isVisible()) break;
    const name = await page
      .getByTestId("story-card")
      .getAttribute("aria-label");
    if (name) seen.push(name);
    if (name === "Quiz: your number one place")
      await card(page, name)
        .getByRole("button", { name: "Skip and show me" })
        .click();
    await page.keyboard.press("ArrowRight");
  }
  expect(seen).toEqual([
    "Your Rewind",
    "Your first purchase",
    "Money moved",
    "Quiz: your number one place",
    "Your top places",
    "Where the money went",
    "The race",
    "On repeat",
    "Your biggest day and your quiet stretch",
    "Your busiest times",
    "Checked against your statements",
    "Your money personality",
    "Your year as a title",
  ]);
  await expect(card(page, "Summary")).toBeVisible();
  await expect(card(page, "Summary")).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/rewind-summary-desktop.png` });
  expect(offenders).toEqual([]);
});

test.describe("the quiz at 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("right, wrong and skip each reveal the number one; keys go on afterwards", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openStory(page);
    let quiz = await toQuiz(page);
    const buttons = quiz.getByRole("button");
    await expect(buttons).toHaveCount(5);
    await expect(buttons.last()).toHaveText("Skip and show me");
    await axe(page);
    await page.screenshot({ path: `${EVIDENCE}/rewind-quiz-390.png` });

    await quiz.getByRole("button", { name: "Corner Cafe" }).focus();
    await page.keyboard.press("Enter");
    const reveal = quiz.getByRole("status");
    await expect(reveal).toContainText("You got it!");
    await expect(reveal).toContainText("Corner Cafe");
    await expect(reveal).toBeFocused();
    await axe(page);
    await page.screenshot({ path: `${EVIDENCE}/rewind-quiz-right-390.png` });
    await page.keyboard.press("ArrowRight");
    await expect(card(page, "Your top places")).toBeVisible();

    await page.keyboard.press("ArrowLeft");
    quiz = card(page, QUIZ);
    const wrong = quiz
      .getByRole("button")
      .filter({ hasNotText: /Corner Cafe|Skip/ })
      .first();
    await wrong.click();
    await expect(quiz.getByRole("status")).toContainText("Not quite");
    await expect(quiz.getByRole("status")).toContainText("Corner Cafe");
    await page.screenshot({ path: `${EVIDENCE}/rewind-quiz-wrong-390.png` });

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    await card(page, QUIZ)
      .getByRole("button", { name: "Skip and show me" })
      .click();
    await expect(card(page, QUIZ).getByRole("status")).toContainText(
      "Your number one was Corner Cafe",
    );
    await page.keyboard.press("ArrowRight");
    await expect(card(page, "Your top places")).toBeVisible();
  });
});

test("a receipt opens and closes by touch, and an unverifiable statement is named on the Verified card", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByTestId("file-input").setInputFiles({
    name: "b.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      [
        "Date,Description,Amount",
        "2025-01-02,TIM HORTONS #1,-4.50",
        "2025-01-03,BOOKS,-20.00",
      ].join("\n"),
    ),
  });
  await page.getByRole("button", { name: /confirm/i }).click();
  await page.getByRole("button", { name: "Play your Rewind" }).click();
  await page.keyboard.press("ArrowRight");
  const first = card(page, "Your first purchase");
  const figure = first.getByRole("button", { name: /show the lines/ });
  await figure.click();
  await expect(first.locator("[data-receipt]")).toContainText("not verified");
  await expect(first).toBeVisible();
  await figure.click();
  await expect(first.locator("[data-receipt]")).toHaveCount(0);

  for (let i = 0; i < 20; i++) {
    if (await card(page, "Checked against your statements").isVisible()) break;
    await page.keyboard.press("ArrowRight");
  }
  const verified = card(page, "Checked against your statements");
  await expect(verified).toContainText("0 of 1 statement Verified");
  await expect(verified).toContainText("Cannot verify");
  await axe(page);
  await page.screenshot({ path: `${EVIDENCE}/rewind-unverified-390.png` });
});

test("the share card saves a 1080 by 1920 PNG with no amount unless the switch is on, and sends nothing", async ({
  page,
}) => {
  const offenders = watchRequests(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openStory(page);
  await page.keyboard.press("Escape");
  const summary = card(page, "Summary");
  const toggle = summary.getByRole("switch", {
    name: "Show amounts on the card",
  });
  const preview = summary.getByTestId("share-preview");
  await expect(toggle).not.toBeChecked();
  await expect(preview).toHaveAttribute("aria-label", /Corner Cafe/);
  await expect(preview).not.toHaveAttribute("aria-label", /\$/);
  await axe(page);
  await page.screenshot({ path: `${EVIDENCE}/rewind-share-390.png` });

  const pngSize = (bytes: Buffer) => ({
    signature: bytes.subarray(1, 4).toString("ascii"),
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  });
  const save = async () => {
    const download = page.waitForEvent("download");
    await summary.getByRole("button", { name: "Save the card (PNG)" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("my-rewind.png");
    return readFileSync(await file.path());
  };
  const hidden = await save();
  expect(pngSize(hidden)).toEqual({
    signature: "PNG",
    width: 1080,
    height: 1920,
  });
  writeFileSync(`${EVIDENCE}/rewind-share-card.png`, hidden);

  await toggle.check();
  await expect(preview).toHaveAttribute(
    "aria-label",
    /\$[\d,]+\.\d\d went out/,
  );
  const shown = await save();
  expect(pngSize(shown)).toEqual({
    signature: "PNG",
    width: 1080,
    height: 1920,
  });
  expect(shown.equals(hidden)).toBe(false);

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Play your Rewind" }).click();
  await page.keyboard.press("Escape");
  await expect(
    card(page, "Summary").getByRole("switch", {
      name: "Show amounts on the card",
    }),
  ).not.toBeChecked();
  expect(offenders).toEqual([]);
});

test("each top place saves its own 1080 by 1920 card, with money only when the switch is on", async ({
  page,
}) => {
  const offenders = watchRequests(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openStory(page);
  await page.keyboard.press("Escape");
  const summary = card(page, "Summary");
  const buttons = summary.getByRole("button", { name: /^Save card: / });
  await expect(buttons).toHaveCount(3);
  await axe(page);
  await buttons.first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${EVIDENCE}/rewind-place-cards-390.png` });

  const save = async (index: number) => {
    const download = page.waitForEvent("download");
    await buttons.nth(index).click();
    const file = await download;
    const bytes = readFileSync(await file.path());
    return { name: file.suggestedFilename(), bytes };
  };
  const first = await save(0);
  expect(first.name).toBe("my-rewind-place-1.png");
  expect(first.bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
  expect(first.bytes.readUInt32BE(16)).toBe(1080);
  expect(first.bytes.readUInt32BE(20)).toBe(1920);
  expect((await save(2)).name).toBe("my-rewind-place-3.png");

  await summary
    .getByRole("switch", { name: "Show amounts on the card" })
    .check();
  const withMoney = await save(0);
  expect(withMoney.bytes.equals(first.bytes)).toBe(false);
  expect(offenders).toEqual([]);
});

test("back on the first card plays it again from the start", async ({
  page,
}) => {
  await openStory(page);
  await expect(card(page, "Your Rewind")).toBeVisible();
  const progress = page.getByTestId("story-progress");
  await progress.evaluate((el) => el.setAttribute("data-seen", "1"));
  await story(page).getByRole("button", { name: "Back" }).click();
  await expect(card(page, "Your Rewind")).toBeVisible();
  await expect(progress).not.toHaveAttribute("data-seen");
  await expect(progress).toHaveCSS("animation-play-state", "running");
  await page.screenshot({
    path: "docs/internal/evidence/rewind-back-first-card.png",
  });
});
