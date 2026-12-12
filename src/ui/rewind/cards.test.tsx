import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { DEMO_ALIASES } from "../../core/merchant/aliases";
import type { RecurringSeries } from "../../core/recurring/types";
import {
  PERSONALITIES,
  type PersonalityFeatures,
} from "../../core/rewind/personality";
import { buildRewind } from "../../core/rewind/stats";
import type { Transaction } from "../../core/types";
import {
  longDate,
  personalityCard,
  personalityWhy,
  raceStory,
  rewindCards,
  verifiedCard,
} from "./cards";
import { ILLUSTRATION_ALT } from "./illustrations";
import { receiptLines } from "./receipts";

let n = 0;
const tx = (
  date: string,
  description: string,
  amount: number,
): Transaction => ({
  id: `t${n++}`,
  date,
  description,
  amount,
  source: { statementId: "s", input: "csv", row: n },
});

const cardsOf = (
  rows: Transaction[],
  verified = true,
  series: readonly RecurringSeries[] = [],
) => {
  const r = buildRewind(
    rows,
    [{ id: "s", period: { start: "2025-01-01", end: "2025-01-31" } }],
    { brands: DEMO_ALIASES },
    new Set(verified ? ["s"] : []),
  );
  if (!r) throw new Error("no rewind");
  return rewindCards(r, series);
};
const html = (rows: Transaction[], verified = true) =>
  new Map(
    cardsOf(rows, verified).map((c) => [
      c.id,
      renderToString(c.body).replaceAll("<!-- -->", ""),
    ]),
  );

describe("rewindCards", () => {
  test("longDate spells the month without Date", () => {
    expect(longDate("2025-01-02")).toBe("January 2, 2025");
    expect(longDate("2025-12-30")).toBe("December 30, 2025");
  });

  test("place cards count unnamed lines and rank up to five places", () => {
    const cards = html([
      tx("2025-01-02", "ACME COFFEE #1_V", -450),
      tx("2025-01-03", "ACME COFFEE #1_V", -450),
      tx("2025-01-04", "STREAMLY* 14.99_V", -1499),
      tx("2025-01-05", "XQZ 12345", -700),
      tx("2025-01-06", "XQZ 12346", -700),
    ]);
    expect(cards.get("visits")).toContain("Acme Coffee");
    expect(cards.get("visits")).toContain("2 visits");
    expect(cards.get("visits")).toContain("2 lines we couldn&#x27;t name");
    expect(cards.get("spend")).toContain("$14.99");
  });

  test("a single unnamed line reads in the singular; no unnamed line, no note", () => {
    const one = html([
      tx("2025-01-02", "ACME COFFEE #1_V", -450),
      tx("2025-01-05", "XQZ 12345", -700),
    ]);
    expect(one.get("visits")).toContain("1 line we couldn&#x27;t name");
    expect(one.get("visits")).toContain("isn&#x27;t counted");
    const none = html([tx("2025-01-02", "ACME COFFEE #1_V", -450)]);
    expect(none.get("visits")).not.toContain("couldn");
  });

  test("figures from a statement that is not verified are labelled", () => {
    const cards = html([tx("2025-01-02", "ACME COFFEE #1_V", -450)], false);
    for (const id of ["first", "money", "visits", "spend"])
      expect(cards.get(id)).toContain("Not verified");
    expect(cards.get("visits")).toContain("not verified");
    expect(cards.get("spend")).toContain("not verified");
  });

  test("only unnamed spending still shows how many lines were left out", () => {
    const cards = html([
      tx("2025-01-05", "XQZ 12345", -700),
      tx("2025-01-06", "XQZ 12346", -700),
    ]);
    expect([...cards.keys()].slice(0, 3)).toEqual(["intro", "money", "visits"]);
    expect(cards.get("visits")).toContain("2 lines we couldn&#x27;t name");
    expect(cards.get("visits")).toContain("could not name any");
  });

  test("six places show only the top five, by money as well", () => {
    const names = [
      "ACME COFFEE #1_V",
      "STREAMLY* 14.99_V",
      "NORTHWIND GYM* 49.99_V",
      "FAKEMART #901 TORONTO ON_V",
      "BAYVIEW BAKERY #12 TORONTO ON_V",
      "CLOUDBOX*STORAGE 2.99_V",
    ];
    const cards = cardsOf(
      names.map((d, i) => tx(`2025-01-0${i + 2}`, d, -(100 + i))),
    );
    const ids = cards.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of cards.filter((c) => c.id === "visits" || c.id === "spend"))
      expect(renderToString(c.body).match(/<li /g)).toHaveLength(5);
  });

  test("the quiz comes before the top places, waits for the reader, and offers every top place", () => {
    const cards = cardsOf(
      [
        "ACME COFFEE #1_V",
        "ACME COFFEE #1_V",
        "STREAMLY* 14.99_V",
        "NORTHWIND GYM* 49.99_V",
      ].map((d, i) => tx(`2025-01-0${i + 2}`, d, -100)),
    );
    const ids = cards.map((c) => c.id);
    expect(ids.indexOf("quiz")).toBeLessThan(ids.indexOf("visits"));
    const quiz = cards.find((c) => c.id === "quiz");
    expect(quiz?.hold).toBe(true);
    const out = renderToString(quiz?.body);
    for (const name of ["Acme Coffee", "Streamly", "Northwind Gym"])
      expect(out).toContain(name);
    expect(out).toContain("Skip and show me");
    expect(out).not.toContain("number one was");
  });

  test("one place gives no quiz", () => {
    expect(
      cardsOf([tx("2025-01-02", "ACME COFFEE #1_V", -450)]).map((c) => c.id),
    ).not.toContain("quiz");
  });

  test("no spending gives the intro, money moved, an empty On repeat, the quiet stretch and the title", () => {
    expect(
      cardsOf([tx("2025-01-02", "PAYROLL ACME", 1000)]).map((c) => c.id),
    ).toEqual(["intro", "money", "repeat", "days", "title"]);
  });

  test("On repeat lists the series, their yearly cost, a price change and the total", () => {
    const series = [
      {
        merchantKey: "STREAMLY",
        displayName: "Streamly",
        annualCost: 22788,
        priceChange: { from: 1699, to: 1899, since: "2025-07-05" },
      },
      { merchantKey: "GYM", displayName: "Gym", annualCost: 58800 },
    ] as unknown as RecurringSeries[];
    const card = cardsOf(
      [tx("2025-01-02", "ACME COFFEE #1_V", -450)],
      true,
      series,
    ).find((c) => c.id === "repeat");
    const out = renderToString(card?.body).replaceAll("<!-- -->", "");
    expect(out).toContain("2 charges on repeat, $815.88 a year");
    expect(out).toContain("Price went from");
    expect(out).toContain("Price went from $16.99 to $18.99 on July 5, 2025");
    expect(
      renderToString(
        cardsOf([tx("2025-01-02", "ACME COFFEE #1_V", -450)]).find(
          (c) => c.id === "repeat",
        )?.body,
      ),
    ).toContain("No subscriptions turned up");
  });

  test("the days and week cards say they use the statement date and label unverified money", () => {
    const cards = html(
      [
        tx("2025-01-03", "ACME COFFEE #1_V", -450),
        tx("2025-01-10", "ACME COFFEE #1_V", -900),
      ],
      false,
    );
    expect(cards.get("days")).toContain("January 10, 2025");
    expect(cards.get("days")).toContain("By the date on your statement");
    expect(cards.get("days")).toContain("Not verified");
    expect(cards.get("week")).toContain("Fridays");
    expect(cards.get("week")).not.toContain("part of the month");
  });
});

describe("raceStory", () => {
  const race = (places: { name: string; ranks: (number | null)[] }[]) => ({
    months: ["2025-01", "2025-02", "2025-03"],
    places,
  });
  test("a change of leader names both and the month of the change", () => {
    expect(
      raceStory(
        race([
          { name: "Cafe", ranks: [2, 1, 1] },
          { name: "Bakery", ranks: [1, 2, 2] },
        ]),
      ),
    ).toBe("Bakery led in January. Cafe took the lead in February.");
  });
  test("one leader all year", () => {
    expect(
      raceStory(
        race([
          { name: "Cafe", ranks: [1, 1, 1] },
          { name: "B", ranks: [2, null, 2] },
        ]),
      ),
    ).toBe("Cafe led every month.");
  });
  test("a month with no leader does not count as the change", () => {
    expect(
      raceStory({
        months: ["2025-01", "2025-02", "2025-03", "2025-04"],
        places: [
          { name: "A", ranks: [1, 2, null, 2] },
          { name: "B", ranks: [2, 1, null, 1] },
        ],
      }),
    ).toBe("A led in January. B took the lead in February.");
  });

  test("the first leader is named for the first month with a leader", () => {
    expect(
      raceStory({
        months: ["2025-01", "2025-02", "2025-03"],
        places: [
          { name: "A", ranks: [null, 1, 2] },
          { name: "B", ranks: [null, 2, 1] },
        ],
      }),
    ).toBe("A led in February. B took the lead in March.");
  });

  test("a lead lost and won back", () => {
    expect(
      raceStory(
        race([
          { name: "Cafe", ranks: [1, 2, 1] },
          { name: "B", ranks: [2, 1, 2] },
        ]),
      ),
    ).toBe("Cafe led at the start and took the lead back by the end.");
  });
});

describe("personality and title cards", () => {
  const f: PersonalityFeatures = {
    spendingLines: 300,
    coveredDays: 365,
    places: 20,
    top3VisitShare: 0.674,
    placesPer30Days: 8.4,
    recurringSeries: 6,
    savedMonths: 1.25,
    spendingDays: 200,
    top10DayShare: 0.42,
    weekendShare: 0.45,
  };

  test.each(PERSONALITIES.map((p) => [p.id, p] as const))(
    "%s renders its name, line, reason and an illustration with a text alternative",
    (id, p) => {
      const out = renderToString(personalityCard(p, f).body).replaceAll(
        "<!-- -->",
        "",
      );
      expect(out).toContain(p.name);
      expect(out).toContain('role="img"');
      expect(out).toContain(`aria-label="${ILLUSTRATION_ALT[id]}"`);
      expect(out).toContain(personalityWhy(p, f).replaceAll("'", "&#x27;"));
    },
  );

  test("each reason states the deciding figure", () => {
    const why = (id: string) => {
      const p = PERSONALITIES.find((q) => q.id === id);
      if (!p) throw new Error(id);
      return personalityWhy(p, f);
    };
    expect(why("habit")).toBe(
      "67% of your visits went to your three favourite places.",
    );
    expect(why("explorer")).toBe("About 8 different places a month.");
    expect(why("subscriptions")).toBe("6 charges came back on a schedule.");
    expect(why("saver")).toBe(
      "Your balance grew by about 1.3 months of spending.",
    );
    expect(why("bigDay")).toBe(
      "Your ten biggest days held 42% of your spending.",
    );
    expect(why("weekend")).toBe(
      "45% of your spending was dated on a Saturday or Sunday.",
    );
  });

  test("the personality card comes when given, and the title card always closes the story", () => {
    const rows = [
      tx("2025-01-02", "ACME COFFEE #1_V", -450),
      tx("2025-01-03", "STREAMLY* 14.99_V", -1499),
    ];
    const [type] = PERSONALITIES;
    if (!type) throw new Error("no type");
    const r = buildRewind(
      rows,
      [{ id: "s", period: { start: "2025-01-01", end: "2025-01-31" } }],
      { brands: DEMO_ALIASES },
      new Set(["s"]),
    );
    if (!r) throw new Error("no rewind");
    const ids = rewindCards(r, [], { personality: { type, features: f } }).map(
      (c) => c.id,
    );
    expect(ids.slice(-2)).toEqual(["personality", "title"]);
    expect(rewindCards(r, []).map((c) => c.id)).not.toContain("personality");
    const title = rewindCards(r, []).at(-1);
    expect(renderToString(title?.body)).toContain("Acme Coffee");
  });
});

describe("receipts and the Verified card", () => {
  test("receipt lines add up to the figure to the cent, oldest first", () => {
    const rows = [
      tx("2025-01-03", "ACME COFFEE #1_V", -450),
      tx("2025-01-02", "STREAMLY* 14.99_V", -1499),
      tx("2025-01-04", "PAYROLL ACME", 100000),
    ];
    const r = buildRewind(
      rows,
      [{ id: "s", period: { start: "2025-01-01", end: "2025-01-31" } }],
      { brands: DEMO_ALIASES },
      new Set(["s"]),
    );
    if (!r) throw new Error("no rewind");
    const book = {
      byId: new Map(rows.map((t) => [t.id, t])),
      verifiedIds: new Set(["s"]),
    };
    const out = receiptLines(r.moneyOut.ids, book);
    expect(out.total).toBe(r.moneyOut.value);
    expect(out.rows.map((t) => t.date)).toEqual(["2025-01-02", "2025-01-03"]);
    expect(receiptLines(r.moneyIn.ids, book).total).toBe(r.moneyIn.value);
    for (const p of r.places)
      expect(receiptLines(p.ids, book).total).toBe(p.money);
  });

  test("the Verified card counts statements and names the ones that did not check out", () => {
    const all = renderToString(
      verifiedCard([
        {
          period: { start: "2025-01-01", end: "2025-01-31" },
          status: "verified",
        },
      ]).body,
    ).replaceAll("<!-- -->", "");
    expect(all).toContain("1 of 1 statement Verified");
    expect(all).toContain("every figure in this story is checked");
    const mixed = renderToString(
      verifiedCard([
        {
          period: { start: "2025-01-01", end: "2025-01-31" },
          status: "verified",
        },
        {
          period: { start: "2025-02-01", end: "2025-02-28" },
          status: "unverifiable",
        },
        {
          period: { start: "2025-03-01", end: "2025-03-31" },
          status: "mismatch",
        },
      ]).body,
    ).replaceAll("<!-- -->", "");
    expect(mixed).toContain("1 of 3 statements Verified");
    expect(mixed).toContain(
      "February 1, 2025 to February 28, 2025: <strong>Cannot verify</strong>",
    );
    expect(mixed).toContain("<strong>Mismatch</strong>");
    expect(mixed).not.toContain("January 1, 2025 to");
  });
});
