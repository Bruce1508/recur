import { ThemeToggle } from "./ThemeToggle";

const PRIMARY =
  "inline-flex min-h-12 items-center justify-center rounded-pill bg-paper px-7 font-display text-lg font-extrabold text-ink outline-offset-3 hover:bg-mint-note focus-visible:outline-3 focus-visible:outline-paper";
const SECONDARY =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-pill bg-mint-note px-7 font-display text-lg font-extrabold text-ink outline-offset-3 focus-within:outline-3 focus-within:outline-paper hover:bg-paper";

/** The first screen: the product, one action, and the way in for your own statements. */
export function Landing({
  onFiles,
  onSample,
}: {
  onFiles: (files: ArrayLike<File>) => void;
  onSample: () => void;
}) {
  return (
    <>
      <section className="flex min-h-svh flex-col overflow-hidden bg-blurple text-paper print:hidden">
        <div className="mx-auto flex max-w-6xl justify-end px-4 pt-4 sm:px-8">
          <ThemeToggle />
        </div>
        <div className="mx-auto grid flex-1 max-w-6xl gap-10 px-4 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-4">
          <div className="flex flex-col justify-center gap-5 pb-2 lg:gap-7 lg:pb-20">
            <h1 className="font-display text-[clamp(4.5rem,19vw,11rem)] leading-[0.82] font-black tracking-[-0.04em]">
              Rewind
            </h1>
            <p className="max-w-[22ch] font-display text-3xl leading-[1.05] font-extrabold text-balance sm:text-4xl">
              Your year in money, as a story.
            </p>
            <p className="max-w-prose text-lg">
              Drop your TD chequing statements and play your year. Every figure
              is checked against the statement, and nothing leaves your browser.
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" className={PRIMARY} onClick={onSample}>
                Play the sample Rewind
              </button>
              <label
                className={SECONDARY}
                onDragOver={(ev) => ev.preventDefault()}
                onDrop={(ev) => {
                  ev.preventDefault();
                  onFiles(ev.dataTransfer.files);
                }}
              >
                Use your own statements
                <input
                  type="file"
                  className="sr-only"
                  accept=".pdf,application/pdf,.csv,text/csv"
                  multiple
                  data-testid="file-input"
                  onChange={(ev) => {
                    onFiles(ev.target.files ?? []);
                    ev.target.value = "";
                  }}
                />
              </label>
            </div>
            <p className="text-sm">
              The sample is a year of an invented account: made-up merchants and
              amounts, nothing from a real statement.
            </p>
          </div>
          <div className="flex items-end justify-center gap-4 pt-2 lg:justify-end">
            <div className="w-[56%] max-w-72 overflow-hidden rounded-t-3xl lg:max-w-[21rem]">
              <img
                src="/story-places.png"
                alt="A Rewind card listing the top five places by money, marked as verified against the statement"
                width="732"
                height="1384"
                className="scale-[1.03]"
              />
            </div>
            <div className="mb-[-3rem] w-[40%] max-w-56 overflow-hidden rounded-t-3xl lg:mb-[-8rem] lg:max-w-60">
              <img
                src="/story-personality.png"
                alt="A Rewind card revealing a money personality"
                width="732"
                height="1384"
                className="scale-[1.03]"
              />
            </div>
          </div>
        </div>
      </section>
      <div className="bg-paper text-ink">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-8 md:grid-cols-2 md:gap-16">
          <section aria-labelledby="get-statements" className="space-y-4">
            <h2
              id="get-statements"
              className="font-display text-3xl font-extrabold text-balance"
            >
              Get your TD statements in three steps
            </h2>
            <ol className="list-decimal space-y-2 pl-6 text-lg">
              <li>
                Sign in to TD online banking and open your chequing account.
              </li>
              <li>
                Go to Statements &amp; Documents and pick a date range. Twelve
                months make the best story.
              </li>
              <li>
                Download each month as a PDF, then drop them all above. On the
                TD app: open the account, then Statements, then save the PDF.
              </li>
            </ol>
          </section>
          <section aria-labelledby="why-safe" className="space-y-4">
            <h2
              id="why-safe"
              className="font-display text-3xl font-extrabold text-balance"
            >
              Why it is safe to drop them here
            </h2>
            <p className="text-lg">
              Your statements are read in this browser tab. Nothing is uploaded,
              there is no account and no tracking. Every figure is checked
              against the balances printed on the statement, and it says so when
              it cannot.
            </p>
            <p className="text-quiet-gray">
              To see it for yourself: open your browser's network tab and drop a
              file, and no request is made. Or turn off Wi-Fi first.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
