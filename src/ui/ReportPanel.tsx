import { useMemo } from "react";
import { layoutReport } from "../core/pdfMask";
import type { RawDocument } from "../core/types";

const SHEET =
  "rounded-3xl bg-white-sheet p-5 ring-1 ring-ink/10 sm:p-8 print:hidden";
const BTN =
  "rounded-pill bg-mint-note px-5 py-1.5 font-medium text-blurple shadow-pill";
const BTN_QUIET =
  "rounded-pill border border-ink/55 bg-white-sheet px-4 py-1 text-ink";
const FINE = "text-sm text-quiet-gray";
const ISSUES = "https://github.com/Bruce1508/recur/issues/new";

// A stable function, so React calls it once on mount and not on every render.
const focusOnMount = (el: HTMLElement | null) => el?.focus();

/** The masked layout of one PDF, shown before the user chooses to download it. Nothing is sent. */
export function ReportPanel({
  doc,
  onClose,
}: {
  doc: RawDocument;
  onClose: () => void;
}) {
  const report = useMemo(() => layoutReport(doc), [doc]);
  const href = useMemo(
    () =>
      report.ok
        ? `data:application/json;charset=utf-8,${encodeURIComponent(report.json.toWellFormed())}`
        : "",
    [report],
  );
  return (
    <section
      className={SHEET}
      aria-labelledby="report-title"
      data-testid="report-panel"
    >
      <h2
        id="report-title"
        ref={focusOnMount}
        tabIndex={-1}
        className="font-display text-2xl font-extrabold"
      >
        Report a problem with this file
      </h2>
      {report.ok ? (
        <>
          <p className="mt-2 max-w-prose">
            This is what the report would hold. Dates, amounts and balances,
            column labels such as "Balance" and the name of the PDF software are
            kept as they are. Every other piece of text keeps only its shape:
            letters become x or X, digits become 9, so word lengths still show.
            Read it before you share it. Nothing is sent anywhere. To report the
            problem, download the file and attach it to a{" "}
            <a
              href={ISSUES}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              GitHub issue
            </a>{" "}
            yourself.
          </p>
          <section aria-label="Masked content of the report">
            <pre
              // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be reachable by keyboard
              tabIndex={0}
              className="my-3 max-h-80 overflow-auto rounded-2xl bg-stone/40 p-3 text-xs"
              data-testid="report-preview"
            >
              {report.json}
            </pre>
          </section>
          <div className="flex flex-wrap items-center gap-3">
            <a href={href} download="recur-report.layout.json" className={BTN}>
              Download report
            </a>
            <button type="button" className={BTN_QUIET} onClick={onClose}>
              Close
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 max-w-prose">
            A report cannot be made from this file: {report.reason}. Nothing was
            written or sent.
          </p>
          <p className={`mt-2 ${FINE}`}>
            You can still describe the problem in a{" "}
            <a
              href={ISSUES}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              GitHub issue
            </a>{" "}
            without attaching the file.
          </p>
          <button
            type="button"
            className={`mt-3 ${BTN_QUIET}`}
            onClick={onClose}
          >
            Close
          </button>
        </>
      )}
    </section>
  );
}
