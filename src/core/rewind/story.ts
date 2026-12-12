import { hash53 } from "../csv/toStatement";
import type { Rewind } from "./stats";

type Tops = Pick<Rewind, "topByVisits" | "topByMoney">;

export const GENERIC_TITLE = "A Year Worth Rewinding";

const TEMPLATES: readonly ((a: string, b: string) => string)[] = [
  (a, b) => `The Year of ${a} and ${b}`,
  (a, b) => `${a}, ${b} and Me`,
  (a, b) => `A Tale of ${a} and ${b}`,
];

/** Pick deterministically from a seed: no Math.random, so the same ledger tells the same story. */
const pickIndex = (seed: string, n: number): number =>
  Number.parseInt(hash53(seed).slice(-6), 16) % n;

/**
 * "Your year as a title" (AC-28): the number one place by visits and the number one by money (or
 * the number two by visits when one place leads both), in one of a few fixed templates. Only top
 * places are named, so an unknown line or a non-place never appears. Fewer than two places gives
 * the generic title.
 */
export function yearTitle(r: Tops): string {
  const a = r.topByVisits[0]?.name;
  const money = r.topByMoney[0]?.name;
  const b = money !== undefined && money !== a ? money : r.topByVisits[1]?.name;
  if (a === undefined || b === undefined) return GENERIC_TITLE;
  const template = TEMPLATES[pickIndex(`${a}\n${b}`, TEMPLATES.length)];
  return template ? template(a, b) : GENERIC_TITLE;
}

export interface Quiz {
  readonly options: readonly string[];
  /** Index of the number one place by visits in `options`. */
  readonly answer: number;
}

const byHash = (seed: string) => (names: readonly string[]) =>
  names
    .map((name) => ({ name, key: hash53(`${seed}\n${name}`) }))
    .sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0))
    .map((o) => o.name);

/**
 * "Guess your number one place" (AC-26): the number one by visits and three others picked from
 * the rest of the top five, in an order fixed by a hash of the names. Null with fewer than two
 * places.
 */
export function quizOf(r: Pick<Rewind, "topByVisits">): Quiz | null {
  const top = r.topByVisits.slice(0, 5).map((p) => p.name);
  const right = top[0];
  if (right === undefined || top.length < 2) return null;
  const order = byHash(top.join("\n"));
  const options = order([right, ...order(top.slice(1)).slice(0, 3)]);
  return { options, answer: options.indexOf(right) };
}
