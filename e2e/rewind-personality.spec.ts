import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { renderToStaticMarkup } from "react-dom/server";
import { PERSONALITIES } from "../src/core/rewind/personality";
import { personalityCard } from "../src/ui/rewind/cards";

const features = {
  spendingLines: 300,
  coveredDays: 365,
  places: 20,
  top3VisitShare: 0.67,
  placesPer30Days: 8.4,
  recurringSeries: 6,
  savedMonths: 1.25,
  spendingDays: 200,
  top10DayShare: 0.42,
  weekendShare: 0.45,
};

test.use({ viewport: { width: 390, height: 844 } });

test("every personality card renders with its illustration and text alternative", async ({
  page,
}) => {
  await page.goto("/");
  for (const p of PERSONALITIES) {
    const card = personalityCard(p, features);
    const markup = renderToStaticMarkup(card.body);
    await page.evaluate(
      ([html, tone]) => {
        const main = document.querySelector("main");
        if (!main) throw new Error("no main");
        main.innerHTML = `<section aria-label="Your money personality" class="m-3 rounded-3xl p-6 ${tone}">${html}</section>`;
      },
      [markup, card.tone] as const,
    );
    const img = page.getByRole("img");
    await expect(img).toHaveCount(1);
    await expect(img).toHaveAccessibleName(/.+/);
    await expect(page.getByRole("heading", { name: p.name })).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .include("main")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    await page.locator("main section").screenshot({
      path: `docs/internal/evidence/rewind-personality-${p.id}.png`,
    });
  }
});
