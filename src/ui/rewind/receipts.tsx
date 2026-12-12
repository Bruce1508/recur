import {
  createContext,
  type ReactNode,
  useContext,
  useId,
  useState,
} from "react";
import { formatCents } from "../../core/money";
import type { Cents, Transaction } from "../../core/types";

export interface ReceiptBook {
  readonly byId: ReadonlyMap<string, Transaction>;
  readonly verifiedIds: ReadonlySet<string>;
}

export const Receipts = createContext<ReceiptBook>({
  byId: new Map(),
  verifiedIds: new Set(),
});

/** The lines behind a figure, oldest first, and their total as positive cents. */
export function receiptLines(
  ids: readonly string[],
  book: ReceiptBook,
): { rows: Transaction[]; total: Cents } {
  const rows = ids
    .flatMap((id) => {
      const t = book.byId.get(id);
      return t ? [t] : [];
    })
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return { rows, total: rows.reduce((s, t) => s + Math.abs(t.amount), 0) };
}

const SHOWN = 40;

/**
 * A line holding a money figure that opens its receipt (#121, AC-29): the lines behind it, each
 * with its statement's status, and their total. A disclosure, so it opens and closes by keyboard or
 * touch. It renders its own line (`as`), so the panel never sits inside a heading or paragraph.
 */
export function Receipt({
  ids,
  as: Line = "p",
  className,
  before,
  after,
  children,
}: {
  ids: readonly string[];
  as?: "h2" | "p";
  className?: string;
  before?: ReactNode;
  after?: ReactNode;
  children: ReactNode;
}) {
  const book = useContext(Receipts);
  const [open, setOpen] = useState(false);
  const panel = useId();
  const { rows, total } = receiptLines(ids, book);

  return (
    <div>
      <Line className={className}>
        {before}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          className="underline decoration-dotted underline-offset-4 outline-offset-2 focus-visible:outline-3 focus-visible:outline-ink"
          onClick={() => setOpen(!open)}
        >
          {children}
          <span className="sr-only">, show the lines behind this figure</span>
        </button>
        {after}
      </Line>
      {open && (
        <div
          id={panel}
          data-receipt
          className="mt-2 rounded-2xl bg-paper p-3 text-left text-sm font-normal text-ink"
        >
          <p className="font-bold">
            {rows.length} line{rows.length === 1 ? "" : "s"}, total{" "}
            {formatCents(total)}
          </p>
          <ul className="mt-1 space-y-1">
            {rows.slice(0, SHOWN).map((t) => (
              <li key={t.id} className="flex gap-2">
                <span className="shrink-0">{t.date}</span>
                <span className="flex-1 truncate">{t.description}</span>
                <span className="shrink-0">
                  {formatCents(Math.abs(t.amount))}
                </span>
                {!book.verifiedIds.has(t.source.statementId) && (
                  <span className="shrink-0 italic">not verified</span>
                )}
              </li>
            ))}
          </ul>
          {rows.length > SHOWN && (
            <p className="mt-1">
              and {rows.length - SHOWN} more; every line is in the transactions
              list after the story.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
