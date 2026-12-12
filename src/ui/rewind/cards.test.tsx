import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { DEMO_ALIASES } from "../../core/merchant/aliases";
import { buildRewind } from "../../core/rewind/stats";
import type { Transaction } from "../../core/types";
import { longDate, rewindCards } from "./cards";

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

const cardsOf = (rows: Transaction[], verified = true) => {
  const r = buildRewind(
    rows,
    [{ id: "s", period: { start: "2025-01-01", end: "2025-01-31" } }],
    { brands: DEMO_ALIASES },
    new Set(verified ? ["s"] : []),
  );
  if (!r) throw new Error("no rewind");
  return rewindCards(r);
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
    expect([...cards.keys()]).toEqual(["intro", "money", "visits"]);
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

  test("no spending gives only the intro and money moved", () => {
    expect(
      cardsOf([tx("2025-01-02", "PAYROLL ACME", 1000)]).map((c) => c.id),
    ).toEqual(["intro", "money"]);
  });
});
