import fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  deniedCount,
  hasUnmappedText,
  layoutReport,
  maskDocument,
  maskRun,
} from "./pdfMask";
import type { RawDocument } from "./types";

// Invented data only.
describe("maskRun", () => {
  test("keeps amounts, dates and structural labels", () => {
    for (const s of [
      "1,234.56",
      "-45.00",
      "$12.30",
      "(7.10)",
      "1,000.00CR",
      "2025-01-03",
      "01/03/2025",
      "Oct 15",
      "OCT15",
      "15 Oct 2025",
      "Balance",
      "WITHDRAWALS",
      "Date",
      "JAN05",
      "STARTING BALANCE",
      "Total",
      "JAN 05/25 - FEB 04/25",
      "Oct 1, 2025 - Oct 31, 2025",
      "OCT 01/25 TO OCT 31/25",
    ])
      expect(maskRun(s)).toBe(s);
  });

  test("replaces everything else by shape: case kept, digits become 9, punctuation kept", () => {
    expect(maskRun("Jane Q. Public")).toBe("Xxxx X. Xxxxxx");
    expect(maskRun("FAKE COFFEE #12")).toBe("XXXX XXXXXX #99");
    expect(maskRun("Acct 4500123412341234")).toBe("Xxxx 9999999999999999");
    expect(maskRun("123 Invented St.")).toBe("999 Xxxxxxxx Xx.");
  });

  test("a period that carries more than two dates is not kept", () => {
    expect(maskRun("JAN 05/25 - FEB 04/25 - MAR 02/25")).toBe(
      "XXX 99/99 - XXX 99/99 - XXX 99/99",
    );
    expect(maskRun("Jane JAN 05/25 - FEB 04/25")).toBe(
      "Xxxx XXX 99/99 - XXX 99/99",
    );
  });

  test("two things that merely look like a period are masked: only month names and short days qualify", () => {
    expect(maskRun("Acct 4500123412341234 - Ref 12")).toBe(
      "Xxxx 9999999999999999 - Xxx 99",
    );
    expect(maskRun("Jane 4165550123 to Bob 1")).toBe(
      "Xxxx 9999999999 xx Xxx 9",
    );
  });

  test("masks accented letters too", () => {
    expect(maskRun("Éléonore")).toBe("Xxxxxxxx");
  });

  test("symbols, combining marks and private-use characters do not survive", () => {
    expect(maskRun("a\u0301@b\ue000\u2022")).toBe("x__x__");
    expect(maskRun("john.doe@bank.com")).toBe("xxxx.xxx_xxxx.xxx");
  });

  test("leaves whitespace-only runs alone", () => {
    expect(maskRun("  ")).toBe("  ");
  });

  test("a number that only looks like part of an amount is not kept", () => {
    expect(maskRun("4500123412341234")).toBe("9999999999999999");
    expect(maskRun("12.3")).toBe("99.9");
  });
});

describe("maskDocument", () => {
  const doc: RawDocument = {
    meta: {
      producer: "Invented PDF Library 1.0",
      creator: "Invented Statements",
      title: "Statement for Jane Q. Public",
    },
    pages: [
      {
        width: 612,
        height: 792,
        items: [
          { str: "Jane Q. Public", x: 50, y: 60, w: 80, h: 10, font: "f1" },
          { str: "Balance", x: 400, y: 120, w: 40, h: 10, font: "f2" },
          { str: "1,234.56", x: 450, y: 140, w: 40, h: 10, font: "f1" },
        ],
      },
    ],
  };

  test("masks item text, keeps geometry and fonts, drops the title", () => {
    const out = maskDocument(doc);
    expect(out.pages[0]?.items.map((i) => i.str)).toEqual([
      "Xxxx X. Xxxxxx",
      "Balance",
      "1,234.56",
    ]);
    expect(out.pages[0]?.items[0]).toMatchObject({
      x: 50,
      y: 60,
      w: 80,
      h: 10,
      font: "f1",
    });
    expect(out.pages[0]).toMatchObject({ width: 612, height: 792 });
    expect(out.meta.producer).toBe("Invented PDF Library 1.0");
    expect(out.meta.title).toBe("Xxxxxxxxx xxx Xxxx X. Xxxxxx");
  });

  test("keeps producer and creator only when they look like software names", () => {
    const meta = (producer: string, creator: string): RawDocument => ({
      meta: { producer, creator },
      pages: [],
    });
    expect(
      maskDocument(meta("Invented PDF Library 1.0", "Acme (R) Writer")).meta,
    ).toEqual({
      producer: "Invented PDF Library 1.0",
      creator: "Acme (R) Writer",
    });
    expect(
      maskDocument(meta("C:\\Users\\jane\\x.pdf", "jane@example.com")).meta,
    ).toEqual({});
    expect(maskDocument(meta("x".repeat(41), "ok")).meta).toEqual({
      creator: "ok",
    });
    expect(
      maskDocument(meta("Statement 4500123456789012", "Acct 1234 job")).meta,
    ).toEqual({});
  });

  test("does not change its input", () => {
    maskDocument(doc);
    expect(doc.pages[0]?.items[0]?.str).toBe("Jane Q. Public");
  });
});

describe("deniedCount", () => {
  test("counts deny-list entries found in the text, ignoring case and blank lines", () => {
    const text = '{"str":"Xxxx"} jane public';
    expect(deniedCount(text, ["Jane Public", "", "  ", "Nobody Here"])).toBe(1);
    expect(deniedCount(text, [])).toBe(0);
  });
});

describe("hasUnmappedText", () => {
  const withText = (str: string): RawDocument => ({
    meta: {},
    pages: [
      {
        width: 612,
        height: 792,
        items: [{ str, x: 0, y: 0, w: 1, h: 1, font: "f" }],
      },
    ],
  });

  test("flags control, private-use and replacement characters (a font with no Unicode map)", () => {
    expect(hasUnmappedText(withText("-$\u00031(\u000338%/"))).toBe(true);
    expect(hasUnmappedText(withText("ab\ue000"))).toBe(true);
    expect(hasUnmappedText(withText("ab\ufffd"))).toBe(true);
  });

  test("accepts ordinary text, tabs and line breaks", () => {
    expect(hasUnmappedText(withText("Jane Q. Public 12.30"))).toBe(false);
    expect(hasUnmappedText(withText("a\tb\r\nc"))).toBe(false);
    expect(hasUnmappedText(withText("Éléonore"))).toBe(false);
  });
});

describe("layoutReport", () => {
  const item = (str: string, x = 1) => ({
    str,
    x,
    y: 2,
    w: 3,
    h: 4,
    font: "f1",
  });
  const docOf = (...strs: string[]): RawDocument => ({
    meta: { producer: "Invented PDF Library 1.0" },
    pages: [{ width: 612, height: 792, items: strs.map((s, i) => item(s, i)) }],
  });

  test("is the masked document as indented JSON with a trailing newline", () => {
    const doc = docOf("Jane Q. Public", "1,234.56");
    const r = layoutReport(doc);
    expect(r).toEqual({
      ok: true,
      json: `${JSON.stringify(maskDocument(doc), null, 1)}\n`,
    });
  });

  test("refuses a document whose text has no Unicode mapping", () => {
    const r = layoutReport(docOf("-$\u00031(\u000338%/"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/Unicode mapping/);
  });

  test("refuses a document too large to preview", () => {
    const r = layoutReport(docOf(...Array.from({ length: 50_001 }, () => "a")));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/too large/);
  });

  test("refuses a document with no text runs", () => {
    for (const doc of [docOf(), docOf("", "  ")]) {
      const r = layoutReport(doc);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason).toMatch(/no text layer/);
    }
  });

  const VOCAB =
    /january|february|march|april|june|july|august|september|october|november|december|sept|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|description|transactions?|withdrawals?|deposits?|debits?|credits?|details|opening|closing|previous|starting|ending|posting|balance|amount|total|date|page|new|cr|dr|to/giu;

  test("property: only whitelisted runs survive; geometry and counts are unchanged", () => {
    const kept = fc.constantFrom(
      "1,234.56",
      "-45.00",
      "2025-01-03",
      "Oct 15",
      "Balance",
      "JAN 05/25 - FEB 04/25",
    );
    const run = fc.oneof(
      fc.string({ unit: "grapheme", maxLength: 24 }),
      fc.stringMatching(/^[A-Za-z0-9 .,#-]{1,20}$/),
      kept,
    );
    fc.assert(
      fc.property(fc.array(run, { minLength: 1, maxLength: 30 }), (runs) => {
        const doc = docOf(...runs);
        const r = layoutReport(doc);
        if (!r.ok) {
          expect(
            hasUnmappedText(doc) || runs.every((s) => s.trim() === ""),
          ).toBe(true);
          return;
        }
        const out = JSON.parse(r.json) as RawDocument;
        const items = out.pages[0]?.items ?? [];
        expect(items).toHaveLength(runs.length);
        expect(out.pages[0]).toMatchObject({ width: 612, height: 792 });
        items.forEach((o, i) => {
          const orig = runs[i] as string;
          expect(o).toMatchObject({ x: i, y: 2, w: 3, h: 4, font: "f1" });
          // A kept run may only hold whitelist words (months, labels, CR/DR, "to") or mask letters x/X.
          if (o.str === orig)
            expect(orig.replace(VOCAB, "")).not.toMatch(/[^\P{L}xX]/u);
          else expect(o.str).toMatch(/^[xX9_\s.,\-/$()%:#&"]*$/u);
        });
      }),
    );
  });
});
