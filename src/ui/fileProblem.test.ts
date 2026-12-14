import { expect, test } from "vitest";
import { READER_START_FAILED } from "../pdf/workerGuard";
import { fileProblem } from "./fileProblem";

const cases: [string, string, RegExp][] = [
  [
    "unsupported format: this kind of statement cannot be read yet",
    "not a TD chequing",
    /credit card or savings/,
  ],
  [
    "cannot read this PDF (PasswordException)",
    "password-protected",
    /ownload it again/,
  ],
  [
    "cannot read this PDF (InvalidPDFException)",
    "damaged or is not a PDF",
    /ownload it again/,
  ],
  ["no transactions were read", "A scan or a photo", /ownload it again/],
  [
    "the statement period was not found",
    "dates are missing",
    /ownload it again/,
  ],
  [READER_START_FAILED, "did not start", /Reload the page/],
  ["over 10 MB", "over 10 MB", /right file/],
  [
    "a column could not be found",
    "a column could not be found",
    /ownload it again/,
  ],
];

test.each(cases)(
  "%s names the cause and the next step",
  (reason, cause, next) => {
    const text = fileProblem("a.pdf", reason);
    expect(text).toMatch(/^a\.pdf: cannot read this file/);
    expect(text).toContain(cause);
    expect(text).toMatch(next);
  },
);

test("no message shows a stack or an internal error class", () => {
  for (const [reason] of cases) {
    expect(fileProblem("a.pdf", reason)).not.toMatch(/Exception|at .*\(|\.ts:/);
  }
});

test("a CSV that cannot be mapped says what a transaction export needs", () => {
  const text = fileProblem("b.csv", "no date column", "csv");
  expect(text).toMatch(/^b\.csv: cannot read this file \(no date column\)/);
  expect(text).toContain("date, description and amount columns");
  expect(text).not.toContain("TD online banking");
});
