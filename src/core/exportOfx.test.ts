import fc from "fast-check";
import { expect, test } from "vitest";
import type { ExportRow } from "./exportCsv";
import { exportLedgerOfx, ofxText } from "./exportOfx";
import type { Transaction } from "./types";

const tx = (
  n: number,
  description: string,
  amount: number,
  statementId = "ok",
): Transaction => ({
  id: `t${n}`,
  date: `2025-03-${String((n % 28) + 1).padStart(2, "0")}`,
  description,
  amount,
  source: { statementId, input: "pdf", page: 1, lineIndex: n },
});

const unescapeOfx = (s: string) =>
  s.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

/** A minimal reader for what the exporter writes, to prove the file says what the ledger says. */
function readBack(ofx: string) {
  return [...ofx.matchAll(/<STMTTRN>\n([\s\S]*?)\n<\/STMTTRN>/g)].map((m) => {
    const field = (tag: string) =>
      unescapeOfx(new RegExp(`<${tag}>(.*)`).exec(m[1] ?? "")?.[1] ?? "");
    return {
      id: field("FITID"),
      date: `${field("DTPOSTED").slice(0, 4)}-${field("DTPOSTED").slice(4, 6)}-${field("DTPOSTED").slice(6, 8)}`,
      amount: Math.round(Number(field("TRNAMT")) * 100),
      type: field("TRNTYPE"),
      memo: field("MEMO"),
    };
  });
}

const opts = { verified: new Set(["ok"]), now: "20251231120000" };

test("every row round-trips: id, date, signed amount, direction and description", () => {
  fc.assert(
    fc.property(
      fc.array(
        fc.record({
          d: fc.stringMatching(/^[A-Za-z0-9 &<>#*.'-]{1,60}$/),
          cents: fc
            .integer({ min: -9_000_000, max: 9_000_000 })
            .filter((c) => c !== 0),
        }),
        { minLength: 1, maxLength: 30 },
      ),
      (xs) => {
        const rows: ExportRow[] = xs.map((x, i) => ({
          account: "A",
          transaction: tx(i, x.d, x.cents),
        }));
        const back = readBack(exportLedgerOfx(rows, opts));
        expect(back).toHaveLength(rows.length);
        for (const [i, b] of back.entries()) {
          const t = rows[i]?.transaction as Transaction;
          expect(b.id).toBe(t.id);
          expect(b.date).toBe(t.date);
          expect(b.amount).toBe(t.amount);
          expect(b.type).toBe(t.amount < 0 ? "DEBIT" : "CREDIT");
          expect(b.memo).toBe(unescapeOfx(ofxText(t.description)));
        }
      },
    ),
  );
});

test("text cannot break out of its field: markup is escaped and a line break is a space", () => {
  const ofx = exportLedgerOfx(
    [{ account: "A", transaction: tx(1, "A</MEMO><TRNAMT>999\nB & C", -100) }],
    opts,
  );
  expect(readBack(ofx)).toHaveLength(1);
  expect(ofx).not.toContain("<TRNAMT>999");
  expect(ofx).toContain("A&lt;/MEMO&gt;&lt;TRNAMT&gt;999 B &amp; C");
});

test("a description a spreadsheet would run as a formula is neutralised (AC-8)", () => {
  const ofx = exportLedgerOfx(
    [{ account: "A", transaction: tx(1, '=HYPERLINK("x")', -100) }],
    opts,
  );
  expect(ofx).toContain("<MEMO>'=HYPERLINK");
});

test("a formula cannot hide behind characters that are trimmed or turned into spaces (AC-8)", () => {
  for (const d of ["\u0085=x", " =x", "\n=cmd", "\u2028=x", "\0=x"]) {
    const ofx = exportLedgerOfx(
      [{ account: "A", transaction: tx(1, d, -100) }],
      opts,
    );
    expect(ofx).toContain("<NAME>'=");
    expect(ofx).toContain("<MEMO>'=");
  }
});

test("a name cut to 32 characters never ends inside an entity, and a line separator stays out of the file", () => {
  for (const d of [
    `${"X".repeat(31)}&W ROOT BEER`,
    `${"X".repeat(29)}A&W`,
    `${"X".repeat(31)}<B`,
  ]) {
    const ofx = exportLedgerOfx(
      [{ account: "A", transaction: tx(1, d, -100) }],
      opts,
    );
    const name = /<NAME>(.*)/.exec(ofx)?.[1] ?? "";
    expect(name).not.toMatch(/&(?!amp;|lt;|gt;)/);
    expect(name).not.toMatch(/&[a-z]*$/);
  }
  const ofx = exportLedgerOfx(
    [{ account: "A", transaction: tx(1, "a\u2028b", -100) }],
    opts,
  );
  expect(ofx).not.toContain("\u2028");
});

test("rows from a statement that did not verify are labelled; verified ones are not", () => {
  const ofx = exportLedgerOfx(
    [
      { account: "A", transaction: tx(1, "GOOD", -100, "ok") },
      { account: "A", transaction: tx(2, "ODD", -200, "bad") },
    ],
    opts,
  );
  const [good, odd] = readBack(ofx);
  expect(good?.memo).toBe("GOOD");
  expect(odd?.memo).toBe("UNVERIFIED: ODD");
  expect(ofx).toContain("<NAME>UNVERIFIED: ODD");
});

test("one statement response per account, and the name stays within 32 characters", () => {
  const long = "X".repeat(80);
  const ofx = exportLedgerOfx(
    [
      { account: "A", transaction: tx(1, long, -100) },
      { account: "B", transaction: tx(2, "SHOP", 500) },
    ],
    opts,
  );
  expect(ofx.match(/<STMTTRNRS>/g)).toHaveLength(2);
  expect(ofx).toContain(`<NAME>${"X".repeat(32)}\n`);
  expect(ofx).toContain(`<MEMO>${long}`);
  expect(ofx).toContain("<DTSERVER>20251231120000");
});
