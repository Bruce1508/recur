import { describe, expect, test } from "vitest";
import { buildLedger } from "../ledger";
import { DEMO_ALIASES } from "../merchant/aliases";
import type { ParsedStatement, Transaction } from "../types";
import {
  PERSONALITIES,
  type PersonalityFeatures,
  personalityFeatures,
  pickPersonality,
  trustedBalanceChange,
} from "./personality";
import { buildRewind } from "./stats";

const base: PersonalityFeatures = {
  spendingLines: 300,
  coveredDays: 365,
  places: 20,
  top3VisitShare: 0.1,
  placesPer30Days: 1,
  recurringSeries: 0,
  savedMonths: 0,
  spendingDays: 200,
  top10DayShare: 0.1,
  weekendShare: 0.1,
};
const pick = (f: Partial<PersonalityFeatures>) =>
  pickPersonality({ ...base, ...f })?.id;

describe("pickPersonality thresholds", () => {
  const cases: [
    string,
    Partial<PersonalityFeatures>,
    Partial<PersonalityFeatures>,
    Partial<PersonalityFeatures>,
  ][] = [
    [
      "habit",
      { top3VisitShare: 0.4 },
      { top3VisitShare: 0.41 },
      { top3VisitShare: 0.39 },
    ],
    [
      "explorer",
      { placesPer30Days: 8 },
      { placesPer30Days: 8.1 },
      { placesPer30Days: 7.9 },
    ],
    [
      "subscriptions",
      { recurringSeries: 5 },
      { recurringSeries: 6 },
      { recurringSeries: 4 },
    ],
    ["saver", { savedMonths: 1 }, { savedMonths: 1.05 }, { savedMonths: 0.95 }],
    [
      "bigDay",
      { top10DayShare: 0.4 },
      { top10DayShare: 0.41 },
      { top10DayShare: 0.39 },
    ],
    [
      "weekend",
      { weekendShare: 0.4 },
      { weekendShare: 0.41 },
      { weekendShare: 0.39 },
    ],
  ];
  test.each(cases)(
    "%s qualifies at and just above its threshold, not just below",
    (id, at, above, below) => {
      expect(pick(at)).toBe(id);
      expect(pick(above)).toBe(id);
      expect(pick(below)).toBe("allRounder");
    },
  );

  test.each([
    ["habit", { top3VisitShare: 0.9, places: 9 }],
    ["saver", { savedMonths: undefined }],
    ["bigDay", { top10DayShare: 0.9, spendingDays: 59 }],
  ] as const)("%s does not qualify below its minimum data", (_id, f) => {
    expect(pick(f)).toBe("allRounder");
  });

  test("the highest score wins; equal scores go to the type higher in the table", () => {
    expect(pick({ top3VisitShare: 0.5, weekendShare: 0.8 })).toBe("weekend");
    expect(pick({ top3VisitShare: 0.8, weekendShare: 0.8 })).toBe("habit");
    expect(pick({ recurringSeries: 10, savedMonths: 2 })).toBe("subscriptions");
  });

  test("too little data gives no personality at all", () => {
    expect(pick({ spendingLines: 29, top3VisitShare: 0.9 })).toBeUndefined();
    expect(pick({ coveredDays: 89, top3VisitShare: 0.9 })).toBeUndefined();
    expect(pick({ spendingLines: 30, coveredDays: 90 })).toBe("allRounder");
  });
});

describe("personality copy", () => {
  test("seven results, each with a name and a line, and no judgement words", () => {
    expect(PERSONALITIES.map((p) => p.id)).toEqual([
      "habit",
      "explorer",
      "subscriptions",
      "saver",
      "bigDay",
      "weekend",
      "allRounder",
    ]);
    for (const p of PERSONALITIES) {
      expect(p.name.length).toBeGreaterThan(0);
      expect(p.line.length).toBeGreaterThan(0);
      expect(`${p.name} ${p.line}`.toLowerCase()).not.toMatch(
        /\b(wasted?|overspent|bad|should|too much|careless|irresponsible)\b/,
      );
    }
  });
});

let n = 0;
const tx = (
  date: string,
  description: string,
  amount: number,
  statementId: string,
  balanceAfter?: number,
): Transaction => ({
  id: `t${n++}`,
  date,
  description,
  amount,
  ...(balanceAfter === undefined ? {} : { balanceAfter }),
  source: { statementId, input: "csv", row: n },
});
const statement = (
  id: string,
  transactions: Transaction[],
): ParsedStatement => ({
  id,
  input: "csv",
  bankId: "unknown",
  kind: "deposit",
  period: {
    start: transactions[0]?.date ?? "",
    end: transactions[transactions.length - 1]?.date ?? "",
  },
  transactions,
  warnings: [],
});

describe("trustedBalanceChange", () => {
  const a = statement("a", [
    tx("2025-01-01", "ACME COFFEE #1_V", -500, "a", 9500),
    tx("2025-01-31", "PAYROLL", 2000, "a", 11500),
  ]);
  const b = statement("b", [
    tx("2025-02-01", "ACME COFFEE #1_V", -500, "b", 11000),
    tx("2025-02-28", "PAYROLL", 2000, "b", 13000),
  ]);

  test("closing minus opening when every statement verifies and chains", () => {
    const ledger = buildLedger([a, b]);
    expect(trustedBalanceChange([a, b], ledger)).toBe(3000);
  });

  test("a row repeated on a day two PDF statements share is counted in both", () => {
    const pdf = (
      id: string,
      start: string,
      end: string,
      opening: number,
      rows: Transaction[],
    ): ParsedStatement => ({
      ...statement(id, rows),
      input: "pdf",
      period: { start, end },
      openingBalance: opening,
      printedTotals: {
        withdrawals: rows.reduce((w, t) => w - Math.min(t.amount, 0), 0),
        deposits: rows.reduce((d, t) => d + Math.max(t.amount, 0), 0),
      },
    });
    const jan = pdf("jan", "2025-01-01", "2025-01-31", 10000, [
      tx("2025-01-31", "ACME COFFEE #1_V", -500, "jan"),
    ]);
    const feb = pdf("feb", "2025-01-31", "2025-02-28", 9500, [
      tx("2025-01-31", "ACME COFFEE #1_V", -500, "feb"),
    ]);
    const ledger = buildLedger([jan, feb]);
    expect(ledger.chain.boundaries.map((b) => b.outcome.status)).toEqual([
      "chained",
    ]);
    expect(ledger.transactions).toHaveLength(1);
    expect(trustedBalanceChange([jan, feb], ledger)).toBe(-1000);
    expect(trustedBalanceChange([jan, jan, feb], ledger)).toBe(-1000);
  });

  test("undefined when a statement does not verify", () => {
    const broken = statement("b", [
      tx("2025-02-01", "ACME COFFEE #1_V", -500, "b", 11000),
      tx("2025-02-28", "PAYROLL", 2000, "b", 13001),
    ]);
    expect(
      trustedBalanceChange([a, broken], buildLedger([a, broken])),
    ).toBeUndefined();
  });

  test("undefined when the chain has a gap", () => {
    const c = statement("c", [
      tx("2025-04-01", "ACME COFFEE #1_V", -500, "c", 20000),
      tx("2025-04-30", "PAYROLL", 2000, "c", 22000),
    ]);
    expect(trustedBalanceChange([a, c], buildLedger([a, c]))).toBeUndefined();
  });

  test("undefined for a credit account or no statements", () => {
    const card = { ...a, kind: "credit" as const };
    expect(trustedBalanceChange([card], buildLedger([card]))).toBeUndefined();
    expect(trustedBalanceChange([], buildLedger([]))).toBeUndefined();
  });
});

describe("personalityFeatures", () => {
  test("derives each feature from the Rewind figures", () => {
    const rows: Transaction[] = [];
    // 30 days in January 2025: Acme every weekday-ish, Mapleview on Saturdays.
    for (let d = 1; d <= 30; d++) {
      const date = `2025-01-${String(d).padStart(2, "0")}`;
      rows.push(tx(date, "ACME COFFEE #1_V", -100, "s"));
    }
    rows.push(
      tx("2025-01-04", "MAPLEVIEW GROCERS #118 TORONTO ON_V", -1000, "s"),
    );
    const r = buildRewind(
      rows,
      [{ id: "s", period: { start: "2025-01-01", end: "2025-01-30" } }],
      { brands: DEMO_ALIASES },
      new Set(["s"]),
    );
    if (!r) throw new Error("expected a rewind");
    const f = personalityFeatures(r, 3, 4000);
    expect(f).toMatchObject({
      spendingLines: 31,
      coveredDays: 30,
      places: 2,
      top3VisitShare: 1,
      placesPer30Days: 2,
      recurringSeries: 3,
      spendingDays: 30,
    });
    // spending 4000 over 30 days: one month of spending is 4000, saved 4000
    expect(f.savedMonths).toBe(1);
    // ten biggest days: Jan 4 (1100) and nine days of 100 = 2000 of 4000
    expect(f.top10DayShare).toBe(0.5);
    // weekends in Jan 1-30 2025: 4,5,11,12,18,19,25,26 -> 8 x 100 + 1000 = 1800 of 4000
    expect(f.weekendShare).toBe(0.45);
    expect(personalityFeatures(r, 3, undefined).savedMonths).toBeUndefined();
  });
});
