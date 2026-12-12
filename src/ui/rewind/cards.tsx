import type { CSSProperties, ReactNode } from "react";
import { formatCents } from "../../core/money";
import type { RecurringSeries } from "../../core/recurring/types";
import type {
  Personality,
  PersonalityFeatures,
} from "../../core/rewind/personality";
import type { Rewind } from "../../core/rewind/stats";
import { quizOf, yearTitle } from "../../core/rewind/story";
import type { PlainDate } from "../../core/types";
import { Illustration } from "./illustrations";
import { QuizCard } from "./QuizCard";
import { Receipt } from "./receipts";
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
        ? "Verified against the statement"
        : "Not verified: from a statement that did not check out"}
    </p>
  );
}

const BIG =
  "story-reveal font-display text-4xl font-black leading-[1.02] tracking-tight sm:text-5xl";
const H2 = "font-display text-3xl font-black leading-tight tracking-tight";
const FIGURE =
  "story-reveal font-display text-4xl font-black leading-[1.02] tracking-tight";

/** A whole number that counts up from zero (CSS only); the real number is what assistive tech reads. */
function CountUp({ to }: { to: number }) {
  return (
    <>
      <span className="sr-only">{to}</span>
      <span
        aria-hidden="true"
        className="count-up"
        style={{ "--to": to } as CSSProperties}
      />
    </>
  );
}

/** The story's cards, in order. */
export function rewindCards(
  r: Rewind,
  series: readonly RecurringSeries[],
  extras: {
    readonly personality?: {
      readonly type: Personality;
      readonly features: PersonalityFeatures;
    } | null;
    /** Each loaded statement's period and reconciliation status, for the Verified card. */
    readonly checks?: readonly StatementCheck[];
  } = {},
): StoryCard[] {
  const { personality, checks } = extras;
  const cards: StoryCard[] = [
    {
      id: "intro",
      title: "Your Rewind",
      tone: "bg-blurple text-paper",
      body: (
        <div className="space-y-4">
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
          <h2 className={BIG}>{longDate(first.date)}</h2>
          <p className="text-xl">
            Your first purchase of the year, at <strong>{first.place}</strong>:
          </p>
          <Receipt className="text-xl" ids={first.ids}>
            {formatCents(first.amount)}
          </Receipt>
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
        <Receipt as="h2" className={BIG} ids={r.moneyOut.ids} after=" went out">
          {formatCents(r.moneyOut.value)}
        </Receipt>
        <Receipt
          className="text-xl"
          ids={r.moneyIn.ids}
          before="and "
          after=" came in."
        >
          {formatCents(r.moneyIn.value)}
        </Receipt>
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
  const quiz = quizOf(r);
  if (quiz)
    cards.push({
      id: "quiz",
      title: "Quiz: your number one place",
      tone: "bg-canary-note",
      hold: true,
      body: <QuizCard quiz={quiz} visits={r.topByVisits[0]?.visits ?? 0} />,
    });
  if (r.topByVisits.length === 0 && r.unnamed.count > 0)
    cards.push(
      placesCard(
        "visits",
        "Your top places",
        "bg-sky-wash",
        [],
        r.unnamed.count,
        r.unnamed.verified,
      ),
    );
  if (r.topByVisits.length > 0)
    cards.push(
      placesCard(
        "visits",
        "Your top places",
        "bg-sky-wash",
        r.topByVisits.map((p) => ({
          ...p,
          figure: `${p.visits} visit${p.visits === 1 ? "" : "s"}`,
        })),
        r.unnamed.count,
        r.topByVisits.every((p) => p.verified),
      ),
      placesCard(
        "spend",
        "Where the money went",
        "bg-salmon-wash",
        r.topByMoney.map((p) => ({
          ...p,
          figure: <Receipt ids={p.ids}>{formatCents(p.money)}</Receipt>,
        })),
        r.unnamed.count,
        r.topByMoney.every((p) => p.verified),
      ),
    );
  if (r.race.places.length > 1) cards.push(raceCard(r.race));
  cards.push(repeatCard(series));
  if (r.biggestDay || r.noSpendStreak) cards.push(daysCard(r));
  if (r.busiestWeekday || r.busiestMonth) cards.push(weekCard(r));
  if (checks && checks.length > 0) cards.push(verifiedCard(checks));
  if (personality)
    cards.push(personalityCard(personality.type, personality.features));
  cards.push(titleCard(yearTitle(r)));
  return cards;
}

const SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;
const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym;
const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

/** One sentence that tells the race: who led first and who held the lead last. */
export function raceStory(race: Rewind["race"]): string {
  const leaders = race.months.map(
    (_, m) => race.places.find((p) => p.ranks[m] === 1)?.name,
  );
  const start = leaders.findIndex((l) => l !== undefined);
  const first = leaders[start];
  if (first === undefined) return "";
  // The month the final leader took over: a month with no leader never counts as a change.
  let prev = first;
  let last = first;
  let since = start;
  for (const [m, l] of leaders.entries()) {
    if (l === undefined || l === prev) continue;
    prev = l;
    last = l;
    since = m;
  }
  if (since === start)
    return `${first} led every month${leaders.includes(undefined) ? " with a visit" : ""}.`;
  if (last === first)
    return `${first} led at the start and took the lead back by the end.`;
  return `${first} led in ${monthName(race.months[start] ?? "")}. ${last} took the lead in ${monthName(race.months[since] ?? "")}.`;
}

function raceCard(race: Rewind["race"]): StoryCard {
  return {
    id: "race",
    title: "The race",
    tone: "bg-canary-note",
    body: (
      <div className="space-y-4">
        <h2 className={H2}>The race for number one</h2>
        <p className="text-xl">{raceStory(race)}</p>
        <table className="w-full table-fixed text-center text-sm">
          <caption className="sr-only">
            Rank by visits each month among your top places; a dash means no
            visit that month
          </caption>
          <thead>
            <tr>
              <th scope="col" className="w-24 text-left">
                Place
              </th>
              {race.months.map((m) => (
                <th key={m} scope="col" className="px-0.5 font-normal">
                  <abbr title={monthName(m)}>
                    {SHORT[Number(m.slice(5, 7)) - 1]?.[0]}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {race.places.map((p) => (
              <tr key={p.name}>
                <th
                  scope="row"
                  className="truncate py-1 pr-1 text-left font-bold"
                >
                  {p.name}
                </th>
                {p.ranks.map((rank, m) => (
                  <td
                    key={race.months[m]}
                    className="race-cell px-0.5"
                    style={{ animationDelay: `${m * 120}ms` }}
                  >
                    <span
                      className={
                        rank === 1
                          ? "inline-block min-w-5 rounded-pill bg-ink font-black text-paper"
                          : ""
                      }
                    >
                      {rank ?? "–"}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm">
          Your top five places by visits, month by month.
        </p>
      </div>
    ),
  };
}

function repeatCard(series: readonly RecurringSeries[]): StoryCard {
  const confirmed = series.filter((s) => s.cadence !== "annual-possible");
  const total = confirmed.reduce((sum, s) => sum + s.annualCost, 0);
  return {
    id: "repeat",
    title: "On repeat",
    tone: "bg-sky-wash",
    body: (
      <div className="space-y-4">
        {series.length === 0 ? (
          <h2 className={H2}>
            No subscriptions turned up in these statements.
          </h2>
        ) : (
          <>
            <h2 className={H2}>
              {confirmed.length} charge{confirmed.length === 1 ? "" : "s"} on
              repeat, {formatCents(total)} a year
            </h2>
            <ul className="space-y-2">
              {series.map((s) => (
                <li
                  key={s.merchantKey}
                  className="rounded-2xl bg-paper/70 px-3 py-2"
                >
                  <span className="font-bold">{s.displayName}</span>:{" "}
                  {formatCents(s.annualCost)} a year
                  {s.cadence === "annual-possible" && (
                    <span className="block text-sm">
                      Possibly yearly, not in the total.
                    </span>
                  )}
                  {s.priceChange && (
                    <span className="block text-sm">
                      Price went from {formatCents(s.priceChange.from)} to{" "}
                      {formatCents(s.priceChange.to)} on{" "}
                      {longDate(s.priceChange.since)}.
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="text-sm">The same charges as the recurring list.</p>
      </div>
    ),
  };
}

function daysCard(r: Rewind): StoryCard {
  const day = r.biggestDay;
  const streak = r.noSpendStreak;
  return {
    id: "days",
    title: "Your biggest day and your quiet stretch",
    tone: "bg-salmon-wash",
    body: (
      <div className="space-y-4">
        {day && (
          <>
            <h2 className={H2}>Your biggest day</h2>
            <p className={FIGURE}>{longDate(day.date)}</p>
            <Receipt className="text-xl" ids={day.ids} after=" in one day.">
              {formatCents(day.amount)}
            </Receipt>
            <Checked verified={day.verified} />
          </>
        )}
        {streak && (
          <>
            <h2 className={`${H2} pt-4`}>Your longest quiet stretch</h2>
            <p className={FIGURE}>
              <CountUp to={streak.days} /> day{streak.days === 1 ? "" : "s"}{" "}
              without spending
            </p>
            <p>
              {longDate(streak.start)} to {longDate(streak.end)}.
            </p>
          </>
        )}
        <p className="text-sm">By the date on your statement.</p>
      </div>
    ),
  };
}

function weekCard(r: Rewind): StoryCard {
  const wd = r.busiestWeekday;
  const month = r.busiestMonth;
  return {
    id: "week",
    title: "Your busiest times",
    tone: "bg-mint-note",
    body: (
      <div className="space-y-4">
        {wd && (
          <>
            <h2 className={H2}>Your busiest day of the week</h2>
            <p className={BIG}>{WEEKDAYS[wd.weekday]}s</p>
            <p className="text-xl">{wd.lines} purchases.</p>
          </>
        )}
        {month && (
          <>
            <h2 className={`${H2} pt-4`}>Your busiest month</h2>
            <p className={FIGURE}>
              {monthName(month.month)}
              {month.partial ? " (part of the month loaded)" : ""}
            </p>
            <Receipt className="text-xl" ids={month.ids} after=" spent.">
              {formatCents(month.amount)}
            </Receipt>
            <Checked verified={month.verified} />
          </>
        )}
        <p className="text-sm">By the date on your statement.</p>
      </div>
    ),
  };
}

function placesCard(
  id: string,
  title: string,
  tone: string,
  rows: readonly { name: string; figure: ReactNode; verified: boolean }[],
  unnamed: number,
  verified: boolean,
): StoryCard {
  return {
    id,
    title,
    tone,
    body: (
      <div className="space-y-4">
        <h2 className={H2}>{title}</h2>
        {rows.length === 0 && (
          <p className="text-xl">
            We could not name any of the places this time.
          </p>
        )}
        <ol className="space-y-2">
          {rows.map((p, i) => (
            <li
              key={p.name}
              className="flex items-baseline gap-3 rounded-2xl bg-paper/70 px-3 py-2"
            >
              <span className="font-display text-2xl font-black">{i + 1}</span>
              <span className="flex-1 font-bold">{p.name}</span>
              <span className="text-right">
                <span className="block">{p.figure}</span>
                {!p.verified && (
                  <span className="block text-sm">not verified</span>
                )}
              </span>
            </li>
          ))}
        </ol>
        {unnamed > 0 && (
          <p className="text-sm">
            {unnamed} line{unnamed === 1 ? "" : "s"} we couldn't name{" "}
            {unnamed === 1 ? "isn't" : "aren't"} counted.
          </p>
        )}
        <Checked verified={verified} />
      </div>
    ),
  };
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Why this type: the one figure that decided it, in plain words. */
export function personalityWhy(p: Personality, f: PersonalityFeatures): string {
  switch (p.id) {
    case "habit":
      return `${pct(f.top3VisitShare)} of your visits went to your three favourite places.`;
    case "explorer":
      return `About ${Math.round(f.placesPer30Days)} different places a month.`;
    case "subscriptions":
      return `${f.recurringSeries} charges came back on a schedule.`;
    case "saver":
      return `Your balance grew by about ${(f.savedMonths ?? 0).toFixed(1)} months of spending.`;
    case "bigDay":
      return `Your ten biggest days held ${pct(f.top10DayShare)} of your spending.`;
    case "weekend":
      return `${pct(f.weekendShare)} of your spending was dated on a Saturday or Sunday.`;
    case "allRounder":
      return "No single habit stood out from the rest.";
  }
}

export function personalityCard(
  p: Personality,
  f: PersonalityFeatures,
): StoryCard {
  return {
    id: "personality",
    title: "Your money personality",
    tone: "bg-sky-wash",
    body: (
      <div className="space-y-4">
        <Illustration id={p.id} />
        <h2 className={BIG}>{p.name}</h2>
        <p className="text-xl">Your money personality. {p.line}</p>
        <p className="text-sm">{personalityWhy(p, f)}</p>
      </div>
    ),
  };
}

function titleCard(title: string): StoryCard {
  return {
    id: "title",
    title: "Your year as a title",
    tone: "bg-salmon-wash",
    body: (
      <div className="space-y-4">
        <h2 className={H2}>Your year as a title</h2>
        <div className="rounded-2xl border-4 border-ink bg-paper p-6">
          <p className="font-display text-2xl font-black leading-tight tracking-tight sm:text-3xl">
            {title}
          </p>
          <p className="mt-6 text-sm">Written by your statements</p>
        </div>
        <p className="text-xl">
          If your year were a book, this would be its title.
        </p>
      </div>
    ),
  };
}

export interface StatementCheck {
  readonly period: { readonly start: PlainDate; readonly end: PlainDate };
  readonly status: "verified" | "mismatch" | "unverifiable";
}

const STATUS_WORD = {
  verified: "Verified",
  mismatch: "Mismatch",
  unverifiable: "Cannot verify",
} as const;

/** The Verified card (#121, AC-29): how many statements checked out, and which did not. */
export function verifiedCard(checks: readonly StatementCheck[]): StoryCard {
  const ok = checks.filter((c) => c.status === "verified").length;
  const bad = checks.filter((c) => c.status !== "verified");
  return {
    id: "verified",
    title: "Checked against your statements",
    tone: "bg-mint-note",
    body: (
      <div className="space-y-4">
        <h2 className={H2}>
          {ok} of {checks.length} statement{checks.length === 1 ? "" : "s"}{" "}
          Verified
        </h2>
        <p>
          {bad.length === 0
            ? "Every printed balance on your statements follows from the amounts, so every figure in this story is checked."
            : "Figures that use these statements are marked “not verified” on their cards:"}
        </p>
        {bad.length > 0 && (
          <ul className="space-y-2">
            {bad.map((c) => (
              <li
                key={`${c.period.start}-${c.period.end}`}
                className="rounded-2xl bg-paper/70 px-3 py-2"
              >
                {longDate(c.period.start)} to {longDate(c.period.end)}:{" "}
                <strong>{STATUS_WORD[c.status]}</strong>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm">
          Tap any underlined figure to see the lines behind it.
        </p>
      </div>
    ),
  };
}
