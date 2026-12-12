import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { GENERIC_TITLE, quizOf, yearTitle } from "./story";

const place = (name: string, visits = 1, money = 100) => ({
  name,
  visits,
  money,
  ids: [],
  verified: true,
});
const r = (byVisits: string[], byMoney: string[] = byVisits) => ({
  topByVisits: byVisits.map((n) => place(n)),
  topByMoney: byMoney.map((n) => place(n)),
});

describe("yearTitle", () => {
  test("names the number one by visits and the number one by money", () => {
    const t = yearTitle(r(["Acme Coffee", "Streamly"], ["Mapleview Grocers"]));
    expect(t).toContain("Acme Coffee");
    expect(t).toContain("Mapleview Grocers");
    expect(t).not.toContain("Streamly");
  });

  test("uses the number two by visits when one place leads both lists", () => {
    const t = yearTitle(r(["Acme Coffee", "Streamly"], ["Acme Coffee"]));
    expect(t).toContain("Acme Coffee");
    expect(t).toContain("Streamly");
  });

  test("fewer than two places gives the generic title", () => {
    expect(yearTitle(r([]))).toBe(GENERIC_TITLE);
    expect(yearTitle(r(["Acme Coffee"]))).toBe(GENERIC_TITLE);
  });

  test("is deterministic and only ever names top places", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.constantFrom("Qa", "Qb", "Qc", "Qd", "Qe", "Qf"), {
          maxLength: 5,
        }),
        fc.uniqueArray(fc.constantFrom("Qa", "Qb", "Qc", "Qd", "Qe", "Qf"), {
          maxLength: 5,
        }),
        (v, m) => {
          const t = yearTitle(r(v, m));
          expect(yearTitle(r(v, m))).toBe(t);
          if (t === GENERIC_TITLE) return;
          const named = new Set<string>([...v, ...m]);
          const words = t.match(/\bQ[a-f]\b/g) ?? [];
          expect(words.length).toBe(2);
          for (const w of words) expect(named.has(w)).toBe(true);
        },
      ),
    );
  });
});

describe("quizOf", () => {
  test("the right answer is the number one by visits, with up to three others from the top five", () => {
    const q = quizOf(r(["A", "B", "C", "D", "E"]));
    expect(q?.options).toHaveLength(4);
    expect(q?.options[q.answer]).toBe("A");
    for (const o of q?.options ?? [])
      expect(["A", "B", "C", "D", "E"]).toContain(o);
    expect(new Set(q?.options).size).toBe(4);
  });

  test("the wrong options come from the rest of the top five, so the fifth can appear", () => {
    const sets = [
      ["A", "B", "C", "D", "E"],
      ["Q", "R", "S", "T", "U"],
      ["Acme", "Bay", "Cloud", "Demo", "Echo"],
      ["V", "W", "X", "Y", "Z"],
      ["M", "N", "O", "P", "K"],
    ];
    const fifths = sets.filter((s) => {
      const q = quizOf(r(s));
      expect(q?.options).toHaveLength(4);
      expect(q?.options[q.answer]).toBe(s[0]);
      for (const o of q?.options ?? []) expect(s).toContain(o);
      return q?.options.includes(s[4] ?? "");
    });
    expect(fifths.length).toBeGreaterThan(0);
  });

  test("two or three places give that many options", () => {
    expect(quizOf(r(["A", "B"]))?.options.toSorted()).toEqual(["A", "B"]);
    expect(quizOf(r(["A", "B", "C"]))?.options).toHaveLength(3);
  });

  test("fewer than two places gives no quiz", () => {
    expect(quizOf(r(["A"]))).toBeNull();
    expect(quizOf(r([]))).toBeNull();
  });

  test("the shuffle is deterministic and does not always put the answer first", () => {
    const sets = [
      ["A", "B", "C", "D"],
      ["Q", "R", "S", "T"],
      ["Acme", "Bay", "Cloud", "Demo"],
      ["W", "X", "Y", "Z"],
      ["M", "N", "O", "P"],
    ];
    const answers = sets.map((s) => {
      const q = quizOf(r(s));
      expect(quizOf(r(s))).toEqual(q);
      return q?.answer;
    });
    expect(new Set(answers).size).toBeGreaterThan(1);
  });
});
