import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { DEMO_ALIASES } from "../../core/merchant/aliases";
import { formatCents } from "../../core/money";
import { addDays } from "../../core/plainDate";
import { buildRewind } from "../../core/rewind/stats";
import { yearTitle } from "../../core/rewind/story";
import type { Transaction } from "../../core/types";
import {
  PLACE_CARDS,
  placeCardLines,
  SHARE_SIZE,
  shareLines,
} from "./shareImage";

const DESCRIPTIONS = [
  "ACME COFFEE #0042 TORONTO ON_V",
  "STREAMLY* 14.99_V",
  "NORTHWIND GYM* 49.99_V",
  "BAYVIEW BAKERY #12 TORONTO ON_V",
  "XQZ 12345",
  "PINEWOOD PHARMACY $1,234.56_V",
  "QUICKFUEL 49.99USD",
  "LANTERN CINEMA USD49.99",
  "HARBOUR BOOKS CAD 12.00",
];
const rows = fc.array(
  fc.record({
    day: fc.integer({ min: 0, max: 360 }),
    d: fc.constantFrom(...DESCRIPTIONS),
    cents: fc.integer({ min: 1, max: 500000 }),
    verified: fc.boolean(),
  }),
  { minLength: 1, maxLength: 40 },
);
const rewindOf = (
  xs: { day: number; d: string; cents: number; verified: boolean }[],
) => {
  const tx: Transaction[] = xs.map((x, i) => ({
    id: `t${i}`,
    date: addDays("2025-01-01", x.day),
    description: x.d,
    amount: -x.cents,
    source: { statementId: x.verified ? "ok" : "bad", input: "csv", row: i },
  }));
  return buildRewind(
    tx,
    [
      { id: "ok", period: { start: "2025-01-01", end: "2025-12-31" } },
      { id: "bad", period: { start: "2025-01-01", end: "2025-12-31" } },
    ],
    { brands: DEMO_ALIASES },
    new Set(["ok"]),
  );
};

describe("shareLines", () => {
  test("is story-sized", () => {
    expect(SHARE_SIZE).toEqual({ width: 1080, height: 1920 });
  });

  test("by default holds no amount: no dollar sign and no figure from the ledger", () => {
    fc.assert(
      fc.property(rows, (xs) => {
        const r = rewindOf(xs);
        if (!r) return;
        const text = shareLines({
          rewind: r,
          title: yearTitle(r),
          statementsVerified: true,
          showAmounts: false,
        })
          .map((l) => l.text)
          .join("\n");
        expect(text).not.toContain("$");
        for (const cents of [
          r.moneyOut.value,
          ...r.places.map((p) => p.money),
          ...xs.map((x) => x.cents),
        ])
          expect(text).not.toContain(formatCents(cents).replace("$", ""));
      }),
    );
  });

  test("with the switch on it shows money out and the top place's spending", () => {
    const r = rewindOf([
      { day: 1, d: DESCRIPTIONS[0] ?? "", cents: 450, verified: true },
      { day: 2, d: DESCRIPTIONS[0] ?? "", cents: 550, verified: true },
    ]);
    if (!r) throw new Error("no rewind");
    const text = shareLines({
      rewind: r,
      title: "T",
      statementsVerified: true,
      showAmounts: true,
    })
      .map((l) => l.text)
      .join("\n");
    expect(text).toContain("$10.00 went out");
    expect(text).toContain("Acme Coffee");
  });

  test("names, counts, personality and title, and says whether every statement verified", () => {
    const r = rewindOf([
      { day: 1, d: DESCRIPTIONS[0] ?? "", cents: 450, verified: true },
      { day: 2, d: DESCRIPTIONS[1] ?? "", cents: 550, verified: false },
    ]);
    if (!r) throw new Error("no rewind");
    const text = shareLines({
      rewind: r,
      title: "The Year of Acme Coffee and Streamly",
      personality: "Creature of Habit",
      statementsVerified: true,
      showAmounts: false,
    })
      .map((l) => l.text)
      .join("\n");
    expect(text).toContain("The Year of Acme Coffee and Streamly");
    expect(text).toContain("Creature of Habit");
    expect(text).toContain("1 visit");
    expect(text).toContain("2 purchases on 2 days");
    expect(text).toContain("Not every statement checked out");
    expect(text).not.toContain("Checked against my statements");
  });

  test("a statement that did not verify turns the line to 'not every statement', even with verified rows", () => {
    const r = rewindOf([
      { day: 1, d: DESCRIPTIONS[0] ?? "", cents: 450, verified: true },
    ]);
    if (!r) throw new Error("no rewind");
    const text = shareLines({
      rewind: r,
      title: "T",
      statementsVerified: false,
      showAmounts: false,
    })
      .map((l) => l.text)
      .join("\n");
    expect(text).toContain("Not every statement checked out");
  });
});

describe("placeCardLines", () => {
  const input = (
    r: NonNullable<ReturnType<typeof rewindOf>>,
    showAmounts: boolean,
  ) => ({
    rewind: r,
    title: "T",
    statementsVerified: true,
    showAmounts,
  });

  test("shows the place, rank and visits from the story's own figures, and no money by default", () => {
    fc.assert(
      fc.property(rows, (xs) => {
        const r = rewindOf(xs);
        if (!r) return;
        for (const [i, p] of r.topByVisits.slice(0, PLACE_CARDS).entries()) {
          const text = placeCardLines(input(r, false), p, i + 1)
            .map((l) => l.text)
            .join("\n");
          expect(text).toContain(p.name);
          expect(text).toContain(`${p.visits} visit`);
          expect(text).toContain(`top place ${i + 1}`);
          expect(text).not.toContain("$");
          expect(text).not.toContain(formatCents(p.money).replace("$", ""));
        }
      }),
    );
  });

  test("with the switch on it adds the money spent there, equal to the story's figure", () => {
    const r = rewindOf([
      { day: 1, d: DESCRIPTIONS[0] ?? "", cents: 450, verified: true },
      { day: 2, d: DESCRIPTIONS[0] ?? "", cents: 550, verified: true },
    ]);
    const place = r?.topByVisits[0];
    if (!r || !place) throw new Error("no rewind");
    const text = placeCardLines(input(r, true), place, 1)
      .map((l) => l.text)
      .join("\n");
    expect(text).toContain("2 visits");
    expect(text).toContain("$10.00 spent there");
  });

  test("says when the place's statements did not all verify", () => {
    const r = rewindOf([
      { day: 1, d: DESCRIPTIONS[0] ?? "", cents: 450, verified: false },
    ]);
    const place = r?.topByVisits[0];
    if (!r || !place) throw new Error("no rewind");
    const text = placeCardLines(input(r, false), place, 1)
      .map((l) => l.text)
      .join("\n");
    expect(text).toContain("Not every statement checked out");
  });
});
