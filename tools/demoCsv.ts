import type { Cents } from "../src/core/types";
import { type Entry, type Layout, prng, renderCsv } from "./make-synthetic";

const LAYOUT: Layout = {
  name: "demo",
  header: true,
  amount: "split",
  balance: true,
  dateFormat: "YYYY-MM-DD",
};

const OPENING = 500000;
const pad = (n: number) => String(n).padStart(2, "0");

interface Row {
  readonly date: string;
  readonly amount: Cents;
  readonly description: string;
}

/**
 * The demo year (AC-32): one invented chequing account for 2025, built so every Rewind card has
 * something to show. A bakery habit gives way to a cafe habit in May (the race changes leader),
 * rent goes by e-transfer and savings by transfer (not places), Streamflix raises its price in
 * July, a yearly domain renews 355 days apart, July 13 to 31 is a trip with no spending (a coffee
 * on August 1 ends it), and a Black Friday at two familiar places is the big day (repeat places, so it is no
 * "possibly yearly" charge). Every merchant is invented.
 */
export function demoRows(): Row[] {
  const rand = prng(2025);
  const between = (lo: number, hi: number) =>
    lo + Math.floor(rand() * (hi - lo + 1));
  const rows: Row[] = [
    { date: "2025-01-02", amount: -425, description: "BAYVIEW BAKERY #12" },
  ];
  const add = (date: string, amount: Cents, description: string) =>
    rows.push({ date, amount, description });

  for (let m = 1; m <= 12; m++) {
    const on = (d: number) => `2025-${pad(m)}-${pad(d)}`;
    // Random purchases avoid the trip (July 13 to 31) and the first of the month.
    const day = () => between(2, m === 7 ? 12 : 28);
    const times = (lo: number, hi: number, f: () => void) => {
      for (let k = between(lo, hi); k > 0; k--) f();
    };
    add(on(1), 240000, "ACME PAYROLL");
    add(on(15), 240000, "ACME PAYROLL");
    add(on(1), -150000, "E-TRANSFER SENT MAPLE PROPERTIES");
    add(on(2), -275000, "TFR-TO SAVINGS 0042");
    add(on(3), -299, "CLOUDBOX STORAGE");
    add(on(5), m < 7 ? -1699 : -1899, "STREAMFLIX");
    add(on(12), -4900, "IRONWORKS GYM");
    const early = m <= 4;
    times(early ? 6 : 1, early ? 8 : 2, () =>
      add(on(day()), -between(325, 650), "BAYVIEW BAKERY #12"),
    );
    times(early ? 2 : 9, early ? 3 : 12, () =>
      add(on(day()), -between(395, 725), "CORNER CAFE"),
    );
    times(3, 4, () =>
      add(on(day()), -between(4000, 11000), `FRESHMART #${between(1, 3)}`),
    );
    times(1, 2, () => add(on(day()), -between(3500, 6500), "QUICKFUEL 2231"));
    add(on(day()), -between(1500, 4500), "HARBOUR BOOKS, DOWNTOWN");
    if (m % 2 === 0)
      add(on(day()), -between(1200, 3800), "PINEWOOD PHARMACY #30");
    if ([3, 5, 9, 10].includes(m))
      add(on(day()), -between(2400, 3600), "LANTERN CINEMA");
  }
  add("2025-01-09", -2400, "DOMAINHOUSE");
  add("2025-12-30", -2400, "DOMAINHOUSE");
  add("2025-08-01", -495, "CORNER CAFE");
  add("2025-11-28", -38950, "HARBOUR BOOKS, DOWNTOWN");
  add("2025-11-28", -24625, "FRESHMART #2");
  // Array.prototype.sort is stable, so same-day rows keep the order they were added in.
  return rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** The bundled sample file: the demo year with every balance printed. */
export function demoCsv(): string {
  let balance = OPENING;
  const entries: Entry[] = demoRows().map((r) => {
    balance += r.amount;
    return { ...r, balance };
  });
  return renderCsv(entries, LAYOUT);
}
