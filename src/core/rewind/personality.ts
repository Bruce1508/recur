import type { Ledger } from "../ledger";
import { reconcile } from "../reconcile";
import type { Cents, ParsedStatement } from "../types";
import { type Rewind, weekdayOf } from "./stats";

/** The inputs of the money personality (PRD §9a), one number per type plus the data minimums. */
export interface PersonalityFeatures {
  readonly spendingLines: number;
  readonly coveredDays: number;
  readonly places: number;
  /** Share of visits at the top three places, 0 to 1. */
  readonly top3VisitShare: number;
  readonly placesPer30Days: number;
  readonly recurringSeries: number;
  /** Balance change in months of spending; undefined when the balance cannot be trusted. */
  readonly savedMonths: number | undefined;
  readonly spendingDays: number;
  /** Share of spending on the ten biggest days, 0 to 1. */
  readonly top10DayShare: number;
  /** Share of spending dated Saturday or Sunday, 0 to 1. */
  readonly weekendShare: number;
}

export type PersonalityId =
  | "habit"
  | "explorer"
  | "subscriptions"
  | "saver"
  | "bigDay"
  | "weekend"
  | "allRounder";

export interface Personality {
  readonly id: PersonalityId;
  readonly name: string;
  readonly line: string;
}

interface Rule extends Personality {
  readonly id: Exclude<PersonalityId, "allRounder">;
  /** Undefined: not enough data for this type. */
  readonly feature: (f: PersonalityFeatures) => number | undefined;
  readonly threshold: number;
}

/** Table order breaks ties. Thresholds are recorded in PRD §9a; change both together. */
const RULES: readonly Rule[] = [
  {
    id: "habit",
    name: "Creature of Habit",
    line: "You know what you like, and you went back for it.",
    feature: (f) => (f.places >= 10 ? f.top3VisitShare : undefined),
    threshold: 0.4,
  },
  {
    id: "explorer",
    name: "Explorer",
    line: "New places all year long. You kept finding somewhere new.",
    feature: (f) => f.placesPer30Days,
    threshold: 8,
  },
  {
    id: "subscriptions",
    name: "Subscription Collector",
    line: "Your favourite things arrive right on schedule.",
    feature: (f) => f.recurringSeries,
    threshold: 5,
  },
  {
    id: "saver",
    name: "Steady Saver",
    line: "Your balance ended higher than it started.",
    feature: (f) => f.savedMonths,
    threshold: 1,
  },
  {
    id: "bigDay",
    name: "Big Day Spender",
    line: "Quiet most days, then all in when it counts.",
    feature: (f) => (f.spendingDays >= 60 ? f.top10DayShare : undefined),
    threshold: 0.4,
  },
  {
    id: "weekend",
    name: "Weekend Spender",
    line: "Weekdays are for routine. Weekends are for living.",
    feature: (f) => f.weekendShare,
    threshold: 0.4,
  },
];

const ALL_ROUNDER: Personality = {
  id: "allRounder",
  name: "All-Rounder",
  line: "No single habit ran your year. A bit of everything.",
};

export const PERSONALITIES: readonly Personality[] = [
  ...RULES.map(({ id, name, line }) => ({ id, name, line })),
  ALL_ROUNDER,
];

/**
 * One personality per ledger (AC-27): a type qualifies at or above its threshold with its minimum
 * data; the highest feature ÷ threshold wins, ties by table order; All-Rounder when none
 * qualifies. Null below 30 spending lines or 90 covered days: too little to say.
 */
export function pickPersonality(f: PersonalityFeatures): Personality | null {
  if (f.spendingLines < 30 || f.coveredDays < 90) return null;
  let best: { rule: Rule; score: number } | undefined;
  for (const rule of RULES) {
    const value = rule.feature(f);
    if (value === undefined || value < rule.threshold) continue;
    const score = value / rule.threshold;
    if (best === undefined || score > best.score) best = { rule, score };
  }
  if (best === undefined) return ALL_ROUNDER;
  const { id, name, line } = best.rule;
  return { id, name, line };
}

/**
 * Closing balance minus opening balance across the ledger, only when it can be trusted: every
 * statement is a verified deposit account and every boundary chains (PRD §9a). Then each
 * statement's closing equals its opening plus its own rows and each opening equals the previous
 * closing, so the change is the sum of every statement's own rows, each statement id once. The
 * ledger's rows are not used: de-duplication can merge an identical row on a day two statements
 * share.
 */
export function trustedBalanceChange(
  statements: readonly ParsedStatement[],
  ledger: Ledger,
): Cents | undefined {
  if (
    statements.length === 0 ||
    statements.some(
      (s) => s.kind !== "deposit" || reconcile(s).status !== "verified",
    ) ||
    ledger.chain.boundaries.some((b) => b.outcome.status !== "chained")
  )
    return undefined;
  const seen = new Set<string>();
  let change = 0;
  for (const s of statements) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    for (const t of s.transactions) change += t.amount;
  }
  return change;
}

/** The features of a Rewind; `balanceChange` from `trustedBalanceChange`. */
export function personalityFeatures(
  r: Rewind,
  recurringSeries: number,
  balanceChange: Cents | undefined,
): PersonalityFeatures {
  const spending = r.spendingByDay.reduce((s, d) => s + d.amount, 0);
  const share = (part: number) => (spending > 0 ? part / spending : 0);
  const visits = r.places.reduce((s, p) => s + p.visits, 0);
  const top3 = r.places.slice(0, 3).reduce((s, p) => s + p.visits, 0);
  const top10Days = [...r.spendingByDay]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 10)
    .reduce((s, d) => s + d.amount, 0);
  const weekend = r.spendingByDay
    .filter((d) => weekdayOf(d.date) >= 5)
    .reduce((s, d) => s + d.amount, 0);
  const monthOfSpending =
    r.coveredDays > 0 ? (spending * 30) / r.coveredDays : 0;
  return {
    spendingLines: r.spendingLines,
    coveredDays: r.coveredDays,
    places: r.places.length,
    top3VisitShare: visits > 0 ? top3 / visits : 0,
    placesPer30Days:
      r.coveredDays > 0 ? (r.places.length * 30) / r.coveredDays : 0,
    recurringSeries,
    savedMonths:
      balanceChange === undefined || monthOfSpending <= 0
        ? undefined
        : balanceChange / monthOfSpending,
    spendingDays: r.spendingDays,
    top10DayShare: share(top10Days),
    weekendShare: share(weekend),
  };
}
