import { decimal, type ExportRow, neutralise } from "./exportCsv";

const NAME_MAX = 32;

/** Statement ids that passed verification; any other row is labelled in the file. */
export interface OfxOptions {
  readonly verified: ReadonlySet<string>;
  /** Written as the file's creation time (`YYYYMMDDHHMMSS`), passed in so the function stays pure. */
  readonly now: string;
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

/** Text for an OFX field: one line, with the three characters SGML reads as markup escaped. */
export function ofxText(text: string): string {
  return neutralise(text)
    .replace(/\p{Cc}+/gu, " ")
    .replace(/[&<>]/g, (c) => ESCAPES[c] ?? c)
    .trim();
}

const day = (date: string) => date.replaceAll("-", "");

/**
 * Merged ledger -> OFX 1.0.2 (SGML), the file Actual Budget and other budgeting apps import
 * directly. One statement response per account letter. Written by hand: no dependency. Descriptions
 * are neutralised like the CSV (AC-8). A row from a statement that did not verify gets an
 * "UNVERIFIED:" prefix in its memo. FITID is the transaction's stable id.
 */
export function exportLedgerOfx(
  rows: readonly ExportRow[],
  { verified, now }: OfxOptions,
): string {
  const accounts = new Map<string, ExportRow[]>();
  for (const row of rows) {
    const list = accounts.get(row.account) ?? [];
    list.push(row);
    accounts.set(row.account, list);
  }
  const statements = [...accounts].map(([account, list], i) => {
    const dates = list.map((r) => r.transaction.date).sort();
    const lines = list.map(({ transaction: t }) => {
      const full = ofxText(t.description);
      const mark = verified.has(t.source.statementId) ? "" : "UNVERIFIED: ";
      return [
        "<STMTTRN>",
        `<TRNTYPE>${t.amount < 0 ? "DEBIT" : "CREDIT"}`,
        `<DTPOSTED>${day(t.date)}`,
        `<TRNAMT>${decimal(t.amount)}`,
        `<FITID>${ofxText(t.id)}`,
        `<NAME>${full.slice(0, NAME_MAX).trim()}`,
        `<MEMO>${mark}${full}`,
        "</STMTTRN>",
      ].join("\n");
    });
    return [
      "<STMTTRNRS>",
      `<TRNUID>${i + 1}`,
      "<STATUS><CODE>0<SEVERITY>INFO</STATUS>",
      "<STMTRS>",
      "<CURDEF>CAD",
      `<BANKACCTFROM><BANKID>000000000<ACCTID>${ofxText(account)}<ACCTTYPE>CHECKING</BANKACCTFROM>`,
      "<BANKTRANLIST>",
      `<DTSTART>${day(dates[0] ?? "")}`,
      `<DTEND>${day(dates[dates.length - 1] ?? "")}`,
      ...lines,
      "</BANKTRANLIST>",
      "</STMTRS>",
      "</STMTTRNRS>",
    ].join("\n");
  });
  return [
    "OFXHEADER:100",
    "DATA:OFXSGML",
    "VERSION:102",
    "SECURITY:NONE",
    "ENCODING:UTF-8",
    "CHARSET:NONE",
    "COMPRESSION:NONE",
    "OLDFILEUID:NONE",
    "NEWFILEUID:NONE",
    "",
    "<OFX>",
    "<SIGNONMSGSRSV1><SONRS>",
    "<STATUS><CODE>0<SEVERITY>INFO</STATUS>",
    `<DTSERVER>${now}`,
    "<LANGUAGE>ENG",
    "</SONRS></SIGNONMSGSRSV1>",
    "<BANKMSGSRSV1>",
    ...statements,
    "</BANKMSGSRSV1>",
    "</OFX>",
    "",
  ].join("\n");
}
