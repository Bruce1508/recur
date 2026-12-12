import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { toStatement } from "../src/core/csv/toStatement";
import { buildLedger } from "../src/core/ledger";
import { BRANDS } from "../src/core/merchant/brands";
import { reconcile } from "../src/core/reconcile";
import { detectRecurring } from "../src/core/recurring/detect";
import { splitSingleCharge } from "../src/core/recurring/split";
import {
  personalityFeatures,
  pickPersonality,
  trustedBalanceChange,
} from "../src/core/rewind/personality";
import { buildRewind } from "../src/core/rewind/stats";
import { quizOf, yearTitle } from "../src/core/rewind/story";
import { analyzeCsv } from "../src/ui/analyze";
import { demoCsv } from "./demoCsv";

const committed = readFileSync("src/ui/demo/sample-chequing.csv", "utf8");

test("the committed demo file is what `npm run demo:build` writes", () => {
  expect(committed).toBe(demoCsv());
});

function load() {
  const a = analyzeCsv(committed);
  if (a.status !== "ready") throw new Error(`demo not ready: ${a.status}`);
  const s = toStatement(a.rows, a.mapping, { kind: "deposit" });
  if (!s.ok) throw new Error(s.reason);
  return s.statement;
}

test("the demo file imports without questions and verifies", () => {
  expect(reconcile(load()).status).toBe("verified");
});

describe("every Rewind card has something to show (AC-32)", () => {
  const statement = load();
  const ledger = buildLedger([statement]);
  const ctx = { brands: BRANDS };
  const r = buildRewind(
    ledger.transactions,
    [statement],
    ctx,
    new Set([statement.id]),
  );
  if (!r) throw new Error("no rewind");
  const series = splitSingleCharge(
    detectRecurring(ledger.transactions, ctx),
  ).main;

  test("one calendar year, one statement, every figure verified", () => {
    expect(r.period).toEqual({ start: "2025-01-01", end: "2025-12-30" });
    expect(r.statementCount).toBe(1);
    expect(r.moneyOut.verified).toBe(true);
  });

  test("a first purchase on the second day of the year", () => {
    expect(r.firstPurchase).toMatchObject({
      date: "2025-01-02",
      place: "Bayview Bakery",
    });
  });

  test("a clear number one by visits, and rent kept out of the places", () => {
    const [first, second] = r.topByVisits;
    expect(first?.name).toBe("Corner Cafe");
    expect((first?.visits ?? 0) - (second?.visits ?? 0)).toBeGreaterThanOrEqual(
      20,
    );
    expect(r.places.map((p) => p.name)).not.toContain("Maple Properties");
    expect(r.nonPlace.count).toBeGreaterThanOrEqual(24);
    expect(r.places.length).toBeGreaterThanOrEqual(10);
  });

  test("the race changes leader: the bakery leads January, the cafe leads December", () => {
    const leader = (month: number) =>
      r.race.places.find((p) => p.ranks[month] === 1)?.name;
    expect(r.race.months).toHaveLength(12);
    expect(leader(0)).toBe("Bayview Bakery");
    expect(leader(11)).toBe("Corner Cafe");
  });

  test("subscriptions on repeat, one with a price change, one yearly", () => {
    const by = (name: string) => series.find((s) => s.displayName === name);
    expect(by("Streamflix")?.priceChange).toMatchObject({
      from: 1699,
      to: 1899,
    });
    expect(by("Ironworks Gym")?.cadence).toBe("monthly");
    expect(by("Cloudbox Storage")?.cadence).toBe("monthly");
    expect(by("Domainhouse")?.cadence).toBe("annual");
  });

  test("a no-spend streak in July and a big day in November", () => {
    expect(r.noSpendStreak).toEqual({
      start: "2025-07-13",
      end: "2025-07-31",
      days: 19,
    });
    expect(r.biggestDay?.date).toBe("2025-11-28");
  });

  test("one personality: Creature of Habit", () => {
    const f = personalityFeatures(
      r,
      series.length,
      trustedBalanceChange([statement], ledger),
    );
    expect(pickPersonality(f)?.id).toBe("habit");
  });

  test("a quiz whose answer is the cafe, and a title that names it", () => {
    const q = quizOf(r);
    expect(q?.options[q.answer]).toBe("Corner Cafe");
    expect(q?.options).toHaveLength(4);
    expect(yearTitle(r)).toContain("Corner Cafe");
  });
});
