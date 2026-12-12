import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { DEMO_ALIASES } from "../merchant/aliases";
import { decodeDescription } from "../merchant/decode";
import { addDays } from "../plainDate";
import type { Transaction } from "../types";
import { buildRewind, isNonPlace, weekdayOf } from "./stats";

const ctx = { brands: DEMO_ALIASES };
let n = 0;
const tx = (
  date: string,
  description: string,
  amount: number,
  statementId = "s1",
): Transaction => ({
  id: `t${n++}`,
  date,
  description,
  amount,
  source: { statementId, input: "csv", row: n },
});
const ok = new Set(["s1"]);

/** One statement per id, its period from its own first and last date. */
const stmts = (rows: readonly Transaction[]) => {
  const m = new Map<string, { start: string; end: string }>();
  for (const t of rows) {
    const p = m.get(t.source.statementId);
    m.set(t.source.statementId, {
      start: p && p.start < t.date ? p.start : t.date,
      end: p && p.end > t.date ? p.end : t.date,
    });
  }
  return [...m].map(([id, period]) => ({ id, period }));
};
const run = (
  rows: readonly Transaction[],
  verified: ReadonlySet<string> = ok,
) => buildRewind(rows, stmts(rows), ctx, verified);

describe("isNonPlace", () => {
  test.each([
    "E-TRANSFER",
    "TFR-TO",
    "SEND E-TFR",
    "ATM WITHDRAWAL",
    "MONTHLY ACCOUNT FEE",
    "OVERDRAFT INTEREST",
    "VISA PAYMENT THANK YOU",
  ])("%s is money moving, not a place", (key) => {
    expect(isNonPlace(key)).toBe(true);
  });
  test.each(["ACME COFFEE", "NORTHWIND GYM", "FEEDLY", "BILL PAYMENT HYDRO"])(
    "%s is a place",
    (key) => {
      expect(isNonPlace(key)).toBe(false);
    },
  );
});

describe("weekdayOf", () => {
  test("Monday is 0, Sunday is 6", () => {
    expect(weekdayOf("2025-01-06")).toBe(0);
    expect(weekdayOf("2025-01-11")).toBe(5);
    expect(weekdayOf("2025-01-12")).toBe(6);
    expect(weekdayOf("1970-01-01")).toBe(3);
  });
});

describe("buildRewind", () => {
  const rows = [
    tx("2025-01-02", "PAYROLL DEP ACME", 200000),
    tx("2025-01-03", "E-TRANSFER 10549382", -5000),
    tx("2025-01-03", "ACME COFFEE #0042 TORONTO ON_V", -450),
    tx("2025-01-03", "MAPLEVIEW GROCERS #118 TORONTO ON_V", -6000),
    tx("2025-01-04", "XQZ 12345", -700),
    tx("2025-01-10", "ACME COFFEE #0107_V", -500),
    tx("2025-02-01", "ACME COFFEE #0042 TORONTO ON_V", -450),
    tx("2025-02-01", "MAPLEVIEW GROCERS #118 TORONTO ON_V", -3000),
    tx("2025-02-02", "STREAMLY* 14.99_V", -1499),
    tx("2025-02-05", "ACME COFFEE #0107_V", -450, "s2"),
    tx("2025-02-05", "FAKEMART #901 TORONTO ON_V", 1000),
    tx("2025-02-20", "MONTHLY ACCOUNT FEE", -1295),
  ];
  const r = run(rows);

  test("period, totals and counts follow the definitions", () => {
    expect(r).not.toBeNull();
    if (!r) return;
    expect(r.period).toEqual({ start: "2025-01-02", end: "2025-02-20" });
    expect(r.statementCount).toBe(2);
    expect(r.moneyOut.value).toBe(
      5000 + 450 + 6000 + 700 + 500 + 450 + 3000 + 1499 + 450 + 1295,
    );
    expect(r.moneyIn.value).toBe(201000);
    expect(r.spendingLines).toBe(8);
    expect(r.spendingDays).toBe(6);
  });

  test("an unverified statement marks every figure that uses it", () => {
    if (!r) return;
    expect(r.moneyOut.verified).toBe(false);
    expect(r.moneyIn.verified).toBe(true);
    const acme = r.places.find((p) => p.name === "Acme Coffee");
    expect(acme?.verified).toBe(false);
    expect(r.places.find((p) => p.name === "Mapleview Grocers")?.verified).toBe(
      true,
    );
  });

  test("top places: visits then money then name; unknown and non-places never ranked", () => {
    if (!r) return;
    expect(r.topByVisits.map((p) => [p.name, p.visits, p.money])).toEqual([
      ["Acme Coffee", 4, 1850],
      ["Mapleview Grocers", 2, 9000],
      ["Streamly", 1, 1499],
    ]);
    expect(r.topByMoney.map((p) => p.name)).toEqual([
      "Mapleview Grocers",
      "Acme Coffee",
      "Streamly",
    ]);
    expect(r.unnamed).toMatchObject({ count: 1, money: 700 });
    expect(r.nonPlace).toMatchObject({ count: 2, money: 6295 });
  });

  test("first purchase is the earliest spending line at a place, ledger order on a tie", () => {
    expect(r?.firstPurchase).toMatchObject({
      date: "2025-01-03",
      place: "Acme Coffee",
      amount: 450,
    });
  });

  test("biggest day by spending sum, earliest on a tie", () => {
    expect(r?.biggestDay).toMatchObject({ date: "2025-01-03", amount: 6450 });
  });

  test("no-spend streak is the longest gap inside the period, earliest on a tie", () => {
    expect(r?.noSpendStreak).toEqual({
      start: "2025-01-11",
      end: "2025-01-31",
      days: 21,
    });
  });

  test("busiest month by spending, partial months labelled", () => {
    expect(r?.busiestMonth).toMatchObject({
      month: "2025-01",
      amount: 7650,
      partial: true,
    });
  });

  test("busiest weekday by spending lines, Monday first on a tie", () => {
    // spending dates: Jan 3 Fri x2, Jan 4 Sat, Jan 10 Fri, Feb 1 Sat x2, Feb 2 Sun, Feb 5 Wed
    expect(r?.busiestWeekday).toEqual({
      weekday: 4,
      lines: 3,
      verified: true,
    });
  });

  test("the race ranks the top places month by month", () => {
    expect(r?.race).toEqual({
      months: ["2025-01", "2025-02"],
      places: [
        { name: "Acme Coffee", ranks: [1, 1] },
        { name: "Mapleview Grocers", ranks: [2, 2] },
        { name: "Streamly", ranks: [null, 3] },
      ],
    });
  });

  test("an empty ledger gives null", () => {
    expect(run([])).toBeNull();
  });

  test("a ledger with no spending has no spending figures", () => {
    const only = run([tx("2025-03-01", "PAYROLL DEP ACME", 100)]);
    expect(only?.firstPurchase).toBeUndefined();
    expect(only?.biggestDay).toBeUndefined();
    expect(only?.busiestMonth).toBeUndefined();
    expect(only?.busiestWeekday).toBeUndefined();
    expect(only?.noSpendStreak).toEqual({
      start: "2025-03-01",
      end: "2025-03-01",
      days: 1,
    });
    expect(only?.topByVisits).toEqual([]);
  });

  test("the race shows a change of leader", () => {
    const race = run([
      tx("2025-01-01", "ACME COFFEE #1_V", -100),
      tx("2025-01-02", "ACME COFFEE #1_V", -100),
      tx("2025-01-03", "STREAMLY* 14.99_V", -100),
      tx("2025-02-01", "STREAMLY* 14.99_V", -100),
      tx("2025-02-02", "STREAMLY* 14.99_V", -100),
      tx("2025-02-03", "ACME COFFEE #1_V", -100),
    ])?.race;
    expect(race?.places).toEqual([
      { name: "Acme Coffee", ranks: [1, 2] },
      { name: "Streamly", ranks: [2, 1] },
    ]);
  });

  test("a missing month is not covered: no streak runs through it, no month counts it", () => {
    const rows = [
      tx("2025-01-01", "ACME COFFEE #1_V", -100),
      tx("2025-01-31", "ACME COFFEE #1_V", -100),
      tx("2025-03-01", "ACME COFFEE #1_V", -100, "s2"),
      tx("2025-03-31", "ACME COFFEE #1_V", -100, "s2"),
    ];
    const r = run(rows, new Set(["s1", "s2"]));
    expect(r?.noSpendStreak).toEqual({
      start: "2025-01-02",
      end: "2025-01-30",
      days: 29,
    });
    expect(r?.race.months).toEqual(["2025-01", "2025-03"]);
  });

  test("a full first and last month is not partial", () => {
    const r2 = run([
      tx("2025-01-01", "ACME COFFEE #1_V", -100),
      tx("2025-01-31", "ACME COFFEE #1_V", -100),
    ]);
    expect(r2?.busiestMonth?.partial).toBe(false);
  });
});

const DESCRIPTIONS = [
  "ACME COFFEE #0042 TORONTO ON_V",
  "MAPLEVIEW GROCERS #118 TORONTO ON_V",
  "STREAMLY* 14.99_V",
  "NORTHWIND GYM* 49.99_V",
  "FAKEMART #901 TORONTO ON_V",
  "BAYVIEW BAKERY #12 TORONTO ON_V",
  "E-TRANSFER 10549382",
  "TFR-TO 0000000",
  "XQZ 12345",
  "MONTHLY ACCOUNT FEE",
];
const arbRows = fc
  .array(
    fc.record({
      day: fc.integer({ min: 0, max: 400 }),
      d: fc.constantFrom(...DESCRIPTIONS),
      amount: fc.integer({ min: -100000, max: 100000 }),
      s: fc.constantFrom("s1", "s2"),
    }),
    { minLength: 1, maxLength: 60 },
  )
  .map((xs) =>
    xs.map((x, i) => {
      const date = addDays("2025-01-01", x.day);
      return {
        id: `p${i}`,
        date,
        description: x.d,
        amount: x.amount,
        source: { statementId: x.s, input: "csv", row: i },
      } satisfies Transaction;
    }),
  );

describe("buildRewind properties", () => {
  test("places, unnamed and non-place lines add up to money out to the cent", () => {
    fc.assert(
      fc.property(arbRows, (rows) => {
        const r = run(rows);
        if (!r) return false;
        const places = r.places.reduce((s, p) => s + p.money, 0);
        const out = rows
          .filter((t) => t.amount < 0)
          .reduce((s, t) => s - t.amount, 0);
        const inn = rows
          .filter((t) => t.amount > 0)
          .reduce((s, t) => s + t.amount, 0);
        return (
          places + r.unnamed.money + r.nonPlace.money === out &&
          r.moneyOut.value === out &&
          r.moneyIn.value === inn
        );
      }),
    );
  });

  test("results do not depend on input order, apart from a same-day first purchase", () => {
    fc.assert(
      fc.property(
        arbRows.chain((rows) =>
          fc.tuple(
            fc.constant(rows),
            fc.shuffledSubarray(rows, {
              minLength: rows.length,
              maxLength: rows.length,
            }),
          ),
        ),
        ([rows, shuffled]) => {
          const a = run(rows);
          const b = buildRewind(shuffled, stmts(rows), ctx, ok);
          const strip = (x: typeof a) => ({
            ...x,
            firstPurchase: x?.firstPurchase?.date,
          });
          expect(strip(b)).toEqual(strip(a));
        },
      ),
    );
  });

  test("a top place is a named reading of a spending line, and there are at most five", () => {
    fc.assert(
      fc.property(arbRows, (rows) => {
        const r = run(rows);
        const names = new Set(
          rows.flatMap((t) => {
            const d = decodeDescription(t.description, ctx);
            return t.amount < 0 &&
              !isNonPlace(d.merchantKey) &&
              d.reading.kind === "name"
              ? [d.reading.name]
              : [];
          }),
        );
        expect(r?.topByVisits.length).toBeLessThanOrEqual(5);
        expect(r?.topByMoney.length).toBeLessThanOrEqual(5);
        for (const p of [...(r?.topByVisits ?? []), ...(r?.topByMoney ?? [])])
          expect(names.has(p.name)).toBe(true);
      }),
    );
  });

  test("the streak is a run of days with no spending line inside the period", () => {
    fc.assert(
      fc.property(arbRows, (rows) => {
        const r = run(rows);
        if (!r?.noSpendStreak) return true;
        const { start, end } = r.noSpendStreak;
        const spendDates = new Set(
          rows
            .filter(
              (t) =>
                t.amount < 0 &&
                !isNonPlace(decodeDescription(t.description, ctx).merchantKey),
            )
            .map((t) => t.date),
        );
        return (
          start >= r.period.start &&
          end <= r.period.end &&
          [...spendDates].every((d) => d < start || d > end)
        );
      }),
    );
  });
  test("the streak is the longest run of covered days with no spending line", () => {
    fc.assert(
      fc.property(arbRows, (rows) => {
        const r = run(rows);
        const spendDates = new Set(
          rows
            .filter(
              (t) =>
                t.amount < 0 &&
                !isNonPlace(decodeDescription(t.description, ctx).merchantKey),
            )
            .map((t) => t.date),
        );
        const covered = new Set<string>();
        for (const { period } of stmts(rows))
          for (let d = period.start; d <= period.end; d = addDays(d, 1))
            covered.add(d);
        let best = 0;
        let cur = 0;
        let prev = "";
        for (const d of [...covered].sort()) {
          cur = spendDates.has(d)
            ? 0
            : prev !== "" && addDays(prev, 1) === d
              ? cur + 1
              : 1;
          prev = d;
          best = Math.max(best, cur);
        }
        expect(r?.noSpendStreak?.days ?? 0).toBe(best);
        expect(r?.coveredDays).toBe(covered.size);
      }),
    );
  });

  test("places are ranked by visits, money, name; the top fives are the heads of those rankings", () => {
    fc.assert(
      fc.property(arbRows, (rows) => {
        const r = run(rows);
        if (!r) return;
        const byMoney = [...r.places].sort(
          (a, b) =>
            b.money - a.money ||
            b.visits - a.visits ||
            (a.name < b.name ? -1 : 1),
        );
        for (let i = 1; i < r.places.length; i++) {
          const a = r.places[i - 1];
          const b = r.places[i];
          if (!a || !b) continue;
          expect(
            a.visits > b.visits ||
              (a.visits === b.visits &&
                (a.money > b.money ||
                  (a.money === b.money && a.name < b.name))),
          ).toBe(true);
        }
        expect(r.topByVisits).toEqual(r.places.slice(0, 5));
        expect(r.topByMoney).toEqual(byMoney.slice(0, 5));
        expect(r.spendingByDay.reduce((s, d) => s + d.amount, 0)).toBe(
          r.moneyOut.value - r.nonPlace.money,
        );
      }),
    );
  });
});
