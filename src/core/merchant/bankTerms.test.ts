import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { tdChequing } from "../profiles/tdChequing";
import { DEMO_ALIASES } from "./aliases";
import { decodeDescription } from "./decode";
import { DESCRIPTORS } from "./descriptors";

const plain = { brands: DEMO_ALIASES };
const ctx = { ...plain, bankTerms: tdChequing.bankTerms };

describe("bank terms (ADR-038)", () => {
  test.each([
    ["XY000 TFR-FR 0000000", "Transfer from another account"],
    ["TFR-TO 0000000", "Transfer to another account"],
    ["NON-TD ATM W/D", "Cash withdrawal at a non-TD ATM"],
    ["RTN NSF", "Returned payment (NSF)"],
    ["000000S0000000WIRE", "Wire transfer"],
  ])("%s reads as %s, from the bank table", (description, name) => {
    expect(decodeDescription(description, ctx).reading).toEqual({
      kind: "name",
      name,
      source: "bank",
      confidence: "high",
    });
  });

  test("without the table the same lines get no table meaning", () => {
    for (const d of ["XY000 TFR-FR 0000000", "NON-TD ATM W/D", "RTN NSF"])
      expect(decodeDescription(d, plain).reading).toEqual({ kind: "unknown" });
  });

  test.each([
    "RTN NSFX",
    "RTN NSF FEE",
    "WIRE FEE",
    "WIRE TRANSFER FEE",
    "NON-TD ATM W/D FEE",
    "TFR-TO SAVINGS",
  ])(
    "a term is the whole key, so %s reads as it does without the table",
    (d) => {
      expect(decodeDescription(d, ctx).reading).toEqual(
        decodeDescription(d, plain).reading,
      );
    },
  );

  test("a user label and a brand both win over a bank term", () => {
    const labels = new Map([["TFR-TO", "To savings"]]);
    expect(
      decodeDescription("TFR-TO 0000000", { ...ctx, labels }).reading,
    ).toMatchObject({ name: "To savings", source: "user" });
    const brands = [{ name: "Demo Brand", match: ["RTN NSF"] }];
    expect(
      decodeDescription("RTN NSF", { ...ctx, brands }).reading,
    ).toMatchObject({ name: "Demo Brand", source: "brand" });
  });

  test("every entry names where its meaning came from", () => {
    expect(tdChequing.bankTerms.length).toBeGreaterThan(0);
    for (const t of tdChequing.bankTerms) {
      expect(t.source.trim()).not.toBe("");
      expect(t.match.length).toBeGreaterThan(0);
    }
  });

  test("the table changes no line of the AC-16 suite that has a name without it", () => {
    for (const d of DESCRIPTORS) {
      const before = decodeDescription(d.description, plain).reading;
      if (before.kind === "name")
        expect(decodeDescription(d.description, ctx).reading).toEqual(before);
    }
  });

  test("the table only ever adds a bank reading, for any text", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const before = decodeDescription(s, plain);
        const after = decodeDescription(s, ctx);
        expect(after.merchantKey).toBe(before.merchantKey);
        if (after.reading.kind === "name" && after.reading.source !== "bank")
          expect(after.reading).toEqual(before.reading);
        if (before.reading.kind === "name" && after.reading.kind === "name")
          expect(["bank", before.reading.source]).toContain(
            after.reading.source,
          );
      }),
    );
  });
});
