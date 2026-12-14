import { READER_START_FAILED } from "../pdf/workerGuard";

const NEXT = "Download it again from TD online banking and drop the new file.";
const AGAIN = `${NEXT[0]?.toLowerCase()}${NEXT.slice(1)}`;

/**
 * One line a person can act on for a file that could not be read: the cause, then the next step.
 * `reason` is the pipeline's own text; a library error name is the only library text it can hold.
 */
export function fileProblem(
  name: string,
  reason: string,
  kind: "pdf" | "csv" = "pdf",
): string {
  const head = `${name}: cannot read this file`;
  if (kind === "csv")
    return `${head} (${reason}). Check that it is a transaction export with date, description and amount columns.`;
  if (reason === READER_START_FAILED)
    return `${head}. The PDF reader did not start. Reload the page and drop it again.`;
  if (reason.startsWith("unsupported format"))
    return `${head} (unsupported format). It is not a TD chequing statement. Rewind reads TD chequing PDFs only, so check that it is not a credit card or savings statement.`;
  if (reason.includes("PasswordException"))
    return `${head}. The PDF is password-protected. TD statements normally are not, so ${AGAIN}`;
  if (reason === "no transactions were read")
    return `${head}. It has no transactions in a form Rewind can read. A scan or a photo has no text, so use the PDF TD generated, not a copy of the paper. ${NEXT}`;
  if (reason === "the statement period was not found")
    return `${head}. The statement dates are missing, which happens when a PDF is re-saved or printed to PDF. ${NEXT}`;
  if (reason.startsWith("cannot read this PDF"))
    return `${head}. The file is damaged or is not a PDF. ${NEXT}`;
  if (reason === "over 10 MB")
    return `${head}. It is over 10 MB, far larger than a statement. Check that it is the right file.`;
  return `${head} (${reason}). If it is a TD statement, ${AGAIN}`;
}
