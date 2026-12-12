import { formatCents } from "../../core/money";
import type { Rewind } from "../../core/rewind/stats";
import type { PlainDate } from "../../core/types";
import type { StoryCard } from "./StoryPlayer";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** "January 2, 2025" from a plain date, without `Date`. */
export function longDate(d: PlainDate): string {
  const [y, m, day] = d.split("-").map(Number);
  return `${MONTHS[(m ?? 1) - 1]} ${day}, ${y}`;
}

export function Checked({ verified }: { verified: boolean }) {
  return (
    <p className="mt-4 inline-block rounded-pill bg-paper/85 px-3 py-1 text-sm font-bold text-ink">
      {verified
        ? "✓ Verified against the statement"
        : "Not verified: from a statement that did not check out"}
    </p>
  );
}

const BIG = "font-display text-4xl font-black leading-tight sm:text-5xl";

/** The story's cards, in order (#116 starts with three; #117 and later add the rest). */
export function rewindCards(r: Rewind): StoryCard[] {
  const cards: StoryCard[] = [
    {
      id: "intro",
      title: "Your Rewind",
      tone: "bg-blurple text-paper",
      body: (
        <div className="space-y-4">
          <p className="font-hand text-lg">Rewind</p>
          <h2 className={BIG}>Your year, from your statements.</h2>
          <p className="text-lg">
            {longDate(r.period.start)} to {longDate(r.period.end)},{" "}
            {r.statementCount} statement{r.statementCount === 1 ? "" : "s"}.
          </p>
          <p>Everything was read on this device. Nothing left your browser.</p>
        </div>
      ),
    },
  ];
  const first = r.firstPurchase;
  if (first)
    cards.push({
      id: "first",
      title: "Your first purchase",
      tone: "bg-canary-note",
      body: (
        <div className="space-y-4">
          <p className="font-hand text-lg">It all started on</p>
          <h2 className={BIG}>{longDate(first.date)}</h2>
          <p className="text-xl">
            at <strong>{first.place}</strong>, {formatCents(first.amount)}.
          </p>
          <p className="text-sm">
            The first purchase at a place we could name, by the date on your
            statement.
          </p>
          <Checked verified={first.verified} />
        </div>
      ),
    });
  cards.push({
    id: "money",
    title: "Money moved",
    tone: "bg-mint-note",
    body: (
      <div className="space-y-4">
        <p className="font-hand text-lg">Money moved</p>
        <h2 className={BIG}>{formatCents(r.moneyOut.value)} went out</h2>
        <p className="text-xl">and {formatCents(r.moneyIn.value)} came in.</p>
        <p>
          {r.spendingLines} purchases on {r.spendingDays} different days.
        </p>
        <p className="text-sm">
          Totals include transfers between your own accounts.
        </p>
        <Checked verified={r.moneyOut.verified && r.moneyIn.verified} />
      </div>
    ),
  });
  return cards;
}
