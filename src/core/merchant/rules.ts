export interface Cleaned {
  readonly merchantKey: string;
  readonly processor?: string;
  readonly bankCode?: string;
  readonly removed: readonly string[];
}

// Hand-written, small on purpose (ADR-021): extend only from a descriptor that is shown to need it.
const PROCESSOR_PREFIX = /^(SQ|TST|PAYPAL|PP)\s*\*\s*|^(SP)\s+/;
const CITIES = new Set([
  "TORONTO",
  "SCARBOROUGH",
  "MISSISSAUGA",
  "BRAMPTON",
  "MARKHAM",
  "OTTAWA",
  "MONTREAL",
  "VANCOUVER",
  "CALGARY",
  "EDMONTON",
  "WINNIPEG",
  "HALIFAX",
]);
const PROVINCES = new Set([
  "ON",
  "QC",
  "BC",
  "AB",
  "MB",
  "SK",
  "NS",
  "NB",
  "NL",
  "PE",
]);

const COMPANY_SUFFIXES = new Set([
  "LTD",
  "LTEE",
  "INC",
  "CORP",
  "LLC",
  "LP",
  "CO",
]);

const tidy = (s: string): string => s.replace(/\s+/g, " ").trim();

/** Upper-case, drop apostrophes, turn a dot that is not inside a number into a space. */
export function normalise(description: string): string {
  return tidy(
    description
      .toUpperCase()
      .replaceAll("'", "")
      .replace(/(?<!\d)\.|\.(?!\d)/g, " "),
  );
}

/**
 * The cleaning rules of ADR-021, in its fixed order, repeated on the key until it stops changing
 * (a cut can expose text another rule would cut, for example a reference behind a stray "_").
 * Each pass only shortens the key, so this ends. Pure and deterministic.
 */
export function clean(description: string): Cleaned {
  let c = cleanOnce(description);
  for (;;) {
    const next = cleanOnce(c.merchantKey);
    if (next.merchantKey === c.merchantKey) return c;
    c = {
      ...c,
      merchantKey: next.merchantKey,
      removed: [...c.removed, ...next.removed],
    };
  }
}

function cleanOnce(description: string): Cleaned {
  let text = normalise(description);
  const removed: string[] = [];
  const cut = (rule: string, re: RegExp): void => {
    const found: string[] = [];
    text = tidy(
      text.replace(re, (m) => {
        found.push(m.trim());
        return " ";
      }),
    );
    for (const f of found) removed.push(`${rule}: ${f}`);
  };

  let bankCode: string | undefined;
  text = text.replace(/[^A-Z0-9_]+$/, "");
  const tail = /_([A-Z])$/.exec(text);
  if (tail) {
    bankCode = tail[1];
    text = tidy(text.slice(0, tail.index));
    removed.push(`bank code: ${tail[0]}`);
  }

  let processor: string | undefined;
  const prefix = PROCESSOR_PREFIX.exec(text);
  if (prefix) {
    processor = prefix[1] ?? prefix[2];
    text = tidy(text.slice(prefix[0].length));
    removed.push(`processor: ${prefix[0].trim()}`);
  }

  cut("truncated bracket", /\([^)]*$/);
  cut("leading asterisk", /^\*+/);
  cut(
    "amount",
    /\*?\s*(?:\b(?:USD|CAD)\s*)?\$?\s*\d+(?:,\d{3})*\.\d{2}(?:\s*(?:USD|CAD)\b)?(?![\d.])/g,
  );
  cut("masked reference", /\*{2,}\s*[A-Z0-9]{3}\b/g);
  cut(
    "opaque code",
    /\/(?:(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{9,12}|[BCDFGHJKLMNPQRSTVWXZ]{9,12})\b/g,
  );
  text = tidy(text.replaceAll("*", " "));
  cut("store number", /#\s*\d+|\bSTORE\s*\d+\b/g);
  cut("wire reference", /\b\d[A-Z0-9]{7,}(?=WIRE$)/);
  cut(
    "reference",
    /\b\d{5,}\b|\b(?=[A-Z0-9]*[A-Z])(?=(?:[A-Z]*\d){2})[A-Z0-9]{4,}\b/g,
  );

  const dropLast = (rule: string, test: (word: string) => boolean): void => {
    const words = text.split(" ");
    const last = words[words.length - 1] ?? "";
    if (words.length > 1 && test(last)) {
      removed.push(`${rule}: ${last}`);
      text = words.slice(0, -1).join(" ");
    }
  };
  dropLast("place", (w) => PROVINCES.has(w));
  dropLast("place", (w) => CITIES.has(w));

  // A trailing 4+ digit token is a store or reference number; a year-like number mid-name stays.
  dropLast("store number", (w) => /^\d{4,}$/.test(w));
  dropLast("company suffix", (w) => COMPANY_SUFFIXES.has(w));

  const merchantKey = text.replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g, "");
  return { merchantKey, processor, bankCode, removed };
}
