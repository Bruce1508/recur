import type { BankTerm } from "../merchant/types";
import type { AccountKind, ParsedStatement } from "../types";

/**
 * One PDF statement format, as data (ADR-020). Adding a bank means adding a profile and fixtures,
 * not changing `parse` or `reconcile`. Every pattern is matched against text, never coordinates.
 */
export interface BankProfile {
  readonly id: string;
  readonly kind: AccountKind;
  /** Every pattern must match some line of the document for `detect` to choose this profile. */
  readonly markers: readonly RegExp[];
  /** Header labels, matched against whole items, case-insensitively. */
  readonly labels: {
    readonly description: string;
    readonly withdrawals: string;
    readonly deposits: string;
    readonly date: string;
    readonly balance: string;
  };
  /** Matches the statement period on a line: start month, day, year, end month, day, year (2-digit years). */
  readonly period: RegExp;
  /** Matches a row date as one item: month name and day, no year. */
  readonly rowDate: RegExp;
  /** Matches the description of the row that carries the opening balance; no other row may set it. */
  readonly openingLabel: RegExp;
  /** Matches the first item of the total row. */
  readonly totalLabel: RegExp;
  /**
   * Some statements print every total row without the `Total` label (seen on real TD statements). When
   * no line of the statement carries a total label, a line holding exactly one withdrawals figure
   * and one deposits figure is the total row. The statement still has to reconcile, so a wrong guess
   * shows as a mismatch.
   */
  readonly unlabelledTotal?: boolean;
  /** Every table page ends with its own `Total` row (ADR-026); `printedTotals` is their sum. */
  readonly pageTotals: boolean;
  /** Only the last table page shows its total on two separate lines, which marks the end of the statement. */
  readonly lastPageRepeatsTotal: boolean;
  /**
   * Matches a page counter in a line's text, with the page number and the page count as the two
   * groups. When every table page carries one, the numbers run 1 to N and N is the number of table
   * pages, the statement is complete, which stands in for the repeated total of the last page.
   */
  readonly pageCounter?: RegExp;
  /** A balance printed as an amount directly followed by this suffix is negative. */
  readonly overdrawnSuffix?: string;
  readonly requiredAnchors: NonNullable<ParsedStatement["requiredAnchors"]>;
  /**
   * Meaning of the one-letter tail a bank puts on a description (`_V`), keyed by the letter. An
   * entry needs a public source from the bank, recorded in docs/RESEARCH.md section 13 (ADR-021).
   */
  readonly bankCodes: Readonly<
    Record<string, { readonly meaning: string; readonly source: string }>
  >;
  /**
   * The bank's own words for moving money (`TFR-TO`), with a general meaning. An entry needs a
   * source: the bank's public text, or the owner's reading of their own statements (ADR-038).
   */
  readonly bankTerms: readonly BankTerm[];
}
