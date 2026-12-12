import { type DecodeContext, decodeDescription } from "../merchant/decode";
import { addDays, addMonths, daysBetween } from "../plainDate";
import { notACharge } from "../recurring/detect";
import type { Cents, ParsedStatement, PlainDate, Transaction } from "../types";

/** Lines behind a figure (sorted ids) and whether all of them come from verified statements. */
export interface Evidence {
  readonly ids: readonly string[];
  readonly verified: boolean;
}

export interface Place extends Evidence {
  readonly name: string;
  readonly visits: number;
  /** Positive cents spent there. */
  readonly money: Cents;
}

export interface Rewind {
  readonly period: { readonly start: PlainDate; readonly end: PlainDate };
  readonly statementCount: number;
  readonly moneyOut: Evidence & { readonly value: Cents };
  readonly moneyIn: Evidence & { readonly value: Cents };
  readonly spendingLines: number;
  readonly spendingDays: number;
  /** Spending per day with spending, oldest first. */
  readonly spendingByDay: readonly {
    readonly date: PlainDate;
    readonly amount: Cents;
  }[];
  /** Days inside a loaded statement's period. */
  readonly coveredDays: number;
  /** Every place, ranked by visits. */
  readonly places: readonly Place[];
  readonly topByVisits: readonly Place[];
  readonly topByMoney: readonly Place[];
  /** Spending lines with no name: counted, never ranked. */
  readonly unnamed: Evidence & {
    readonly count: number;
    readonly money: Cents;
  };
  /** Money-out lines that move money rather than buy something. */
  readonly nonPlace: Evidence & {
    readonly count: number;
    readonly money: Cents;
  };
  readonly firstPurchase?: Evidence & {
    readonly date: PlainDate;
    readonly place: string;
    readonly amount: Cents;
  };
  readonly biggestDay?: Evidence & {
    readonly date: PlainDate;
    readonly amount: Cents;
  };
  /** Longest run of covered days with no spending line; never runs through an uncovered day. */
  readonly noSpendStreak?: {
    readonly start: PlainDate;
    readonly end: PlainDate;
    readonly days: number;
  };
  readonly busiestMonth?: Evidence & {
    readonly month: string;
    readonly amount: Cents;
    /** Not every day of the month is covered by a loaded statement. */
    readonly partial: boolean;
  };
  /** 0 is Monday. */
  readonly busiestWeekday?: {
    readonly weekday: number;
    readonly lines: number;
    readonly verified: boolean;
  };
  /** Covered months, and each top place's rank among the top five by visits that month (null: no visit). */
  readonly race: {
    readonly months: readonly string[];
    readonly places: readonly {
      readonly name: string;
      readonly ranks: readonly (number | null)[];
    }[];
  };
}

const EXTRA_NON_PLACE = new Set([
  "FEE",
  "FEES",
  "INTEREST",
  "CHQ",
  "CHEQUE",
  "LOAN",
  "MORTGAGE",
  "MTG",
]);

/** PRD §9a: a cleaned description that moves money (transfers, cash, card payments, cheques, loans, fees, interest). */
export const isNonPlace = (key: string): boolean =>
  notACharge(key) ||
  key.split(/[^A-Z0-9]+/).some((w) => EXTRA_NON_PLACE.has(w));

/** 0 is Monday. 1970-01-01 was a Thursday. */
export const weekdayOf = (date: PlainDate): number =>
  (((daysBetween("1970-01-01", date) + 3) % 7) + 7) % 7;

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function evidence(
  rows: readonly Transaction[],
  verifiedIds: ReadonlySet<string>,
): Evidence {
  return {
    ids: rows.map((t) => t.id).sort(cmp),
    verified: rows.every((t) => verifiedIds.has(t.source.statementId)),
  };
}

const spent = (rows: readonly Transaction[]): Cents =>
  rows.reduce((s, t) => s - t.amount, 0);

function push<K, V>(m: Map<K, V[]>, k: K, v: V): void {
  const rows = m.get(k);
  if (rows) rows.push(v);
  else m.set(k, [v]);
}

/** Days inside some statement's period (PRD §9a "covered day"), sorted. */
function coveredDays(
  statements: readonly Pick<ParsedStatement, "period">[],
): PlainDate[] {
  const days = new Set<PlainDate>();
  for (const { period } of statements)
    for (let d = period.start; d <= period.end; d = addDays(d, 1)) days.add(d);
  return [...days].sort(cmp);
}

/**
 * The figures behind every Rewind card (PRD §9a, AC-19 to AC-24). `transactions` is the merged
 * ledger in ledger order; `statements` gives the covered days. Pure; the result depends on input
 * order only for a same-day tie of the first purchase. Null for an empty ledger.
 */
export function buildRewind(
  transactions: readonly Transaction[],
  statements: readonly Pick<ParsedStatement, "id" | "period">[],
  ctx: DecodeContext,
  verifiedIds: ReadonlySet<string>,
): Rewind | null {
  const first = transactions[0];
  if (first === undefined) return null;

  const out: Transaction[] = [];
  const inn: Transaction[] = [];
  const nonPlace: Transaction[] = [];
  const unnamed: Transaction[] = [];
  const spending: Transaction[] = [];
  const byPlace = new Map<string, Transaction[]>();
  const placeOf = new Map<string, string>();
  let start = first.date;
  let end = first.date;
  for (const t of transactions) {
    if (t.date < start) start = t.date;
    if (t.date > end) end = t.date;
    if (t.amount > 0) inn.push(t);
    if (t.amount >= 0) continue;
    out.push(t);
    const d = decodeDescription(t.description, ctx);
    if (isNonPlace(d.merchantKey)) {
      nonPlace.push(t);
      continue;
    }
    spending.push(t);
    if (d.reading.kind === "name") {
      push(byPlace, d.reading.name, t);
      placeOf.set(t.id, d.reading.name);
    } else unnamed.push(t);
  }

  const places = [...byPlace].map(
    ([name, rows]): Place => ({
      name,
      visits: rows.length,
      money: spent(rows),
      ...evidence(rows, verifiedIds),
    }),
  );
  const byVisits = (a: Place, b: Place) =>
    b.visits - a.visits || b.money - a.money || cmp(a.name, b.name);
  places.sort(byVisits);
  const topByVisits = places.slice(0, 5);
  const topByMoney = [...places]
    .sort(
      (a, b) => b.money - a.money || b.visits - a.visits || cmp(a.name, b.name),
    )
    .slice(0, 5);

  const byDay = new Map<PlainDate, Transaction[]>();
  const byMonth = new Map<string, Transaction[]>();
  for (const t of spending) {
    push(byDay, t.date, t);
    push(byMonth, t.date.slice(0, 7), t);
  }

  let firstPurchase: Rewind["firstPurchase"];
  for (const t of transactions) {
    const place = placeOf.get(t.id);
    if (place === undefined) continue;
    if (firstPurchase === undefined || t.date < firstPurchase.date)
      firstPurchase = {
        date: t.date,
        place,
        amount: -t.amount,
        ...evidence([t], verifiedIds),
      };
  }

  let biggestDay: Rewind["biggestDay"];
  for (const [date, rows] of [...byDay].sort(([a], [b]) => cmp(a, b))) {
    const amount = spent(rows);
    if (biggestDay === undefined || amount > biggestDay.amount)
      biggestDay = { date, amount, ...evidence(rows, verifiedIds) };
  }

  const covered = coveredDays(statements);
  let noSpendStreak: Rewind["noSpendStreak"];
  let run: { start: PlainDate; days: number } | undefined;
  let prev: PlainDate | undefined;
  for (const d of covered) {
    const contiguous = prev !== undefined && daysBetween(prev, d) === 1;
    prev = d;
    if (byDay.has(d)) {
      run = undefined;
      continue;
    }
    run =
      run && contiguous
        ? { ...run, days: run.days + 1 }
        : { start: d, days: 1 };
    if (noSpendStreak === undefined || run.days > noSpendStreak.days)
      noSpendStreak = { start: run.start, end: d, days: run.days };
  }

  const coveredPerMonth = new Map<string, number>();
  for (const d of covered) {
    const m = d.slice(0, 7);
    coveredPerMonth.set(m, (coveredPerMonth.get(m) ?? 0) + 1);
  }
  const months = [...coveredPerMonth.keys()].sort(cmp);
  let busiestMonth: Rewind["busiestMonth"];
  for (const month of months) {
    const rows = byMonth.get(month);
    if (rows === undefined) continue;
    const amount = spent(rows);
    if (busiestMonth === undefined || amount > busiestMonth.amount) {
      const firstDay = `${month}-01`;
      const length = daysBetween(firstDay, addMonths(firstDay, 1));
      busiestMonth = {
        month,
        amount,
        partial: (coveredPerMonth.get(month) ?? 0) < length,
        ...evidence(rows, verifiedIds),
      };
    }
  }

  const perWeekday: Transaction[][] = [[], [], [], [], [], [], []];
  for (const t of spending) perWeekday[weekdayOf(t.date)]?.push(t);
  let busiestWeekday: Rewind["busiestWeekday"];
  for (const [weekday, rows] of perWeekday.entries())
    if (rows.length > 0 && rows.length > (busiestWeekday?.lines ?? 0))
      busiestWeekday = {
        weekday,
        lines: rows.length,
        verified: evidence(rows, verifiedIds).verified,
      };

  const race = {
    months,
    places: topByVisits.map((p) => ({
      name: p.name,
      ranks: months.map((month) => {
        const visits = (q: Place) =>
          (byPlace.get(q.name) ?? []).filter((t) => t.date.startsWith(month))
            .length;
        const mine = visits(p);
        if (mine === 0) return null;
        return (
          1 +
          topByVisits.filter((q, i) => {
            const theirs = visits(q);
            return (
              theirs > mine || (theirs === mine && i < topByVisits.indexOf(p))
            );
          }).length
        );
      }),
    })),
  };

  return {
    period: { start, end },
    statementCount: statements.length,
    moneyOut: { value: spent(out), ...evidence(out, verifiedIds) },
    moneyIn: { value: -spent(inn), ...evidence(inn, verifiedIds) },
    spendingLines: spending.length,
    spendingDays: byDay.size,
    spendingByDay: [...byDay]
      .map(([date, rows]) => ({ date, amount: spent(rows) }))
      .sort((a, b) => cmp(a.date, b.date)),
    coveredDays: covered.length,
    places,
    topByVisits,
    topByMoney,
    unnamed: {
      count: unnamed.length,
      money: spent(unnamed),
      ...evidence(unnamed, verifiedIds),
    },
    nonPlace: {
      count: nonPlace.length,
      money: spent(nonPlace),
      ...evidence(nonPlace, verifiedIds),
    },
    firstPurchase,
    biggestDay,
    noSpendStreak,
    busiestMonth,
    busiestWeekday,
    race,
  };
}
