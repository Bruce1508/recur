# Rewind: a year-in-review for your bank statements

Plan written 2026-12-12 at the owner's request (ADR-034). Working name "Rewind"; "Wrapped" is Spotify's trademark and is not used in the product. Milestones M10 to M12 and their GitHub issues track the work; this file is the reference for what each card shows and why.

## 1. Why reframe

The recurring-charge finder asks people to log in, download PDFs and drop them in, for a result they can get by handing their bank login to an aggregator. Convenience wins that trade. A year-in-review gives a different reason to download the files: curiosity about yourself and something worth sharing. The engine underneath stays: verified PDF parsing (12 of 12 real TD statements, 972 rows, ADR-033), the decoder, recurring detection, all in the browser with nothing uploaded.

What no recap found in the research offers: it runs on statements from the bank you already have, every figure is checked against the statement's own balances, and the data never leaves the device. Bank recaps exist inside banks' own apps (Monzo's "Year in Monzo"); none was found for Canadian banks, and none that works across banks or offline. Not found is not proof of absence; re-check before public copy.

## 2. Research: what Spotify Wrapped does

Sources read on 2026-12-12: Spotify newsroom for 2025 and 2026 Wrapped, coverage in The Verge, Loudwire and Gizmodo, the Growth.Design case study, Irrational Labs, Fast Company on the 2026 design, Monzo's Year in Monzo page.

**Format.** Full-screen stories, one fact per slide, tap to advance, a segmented progress bar, bold type on flat colour fields, motion on every reveal, a closing summary card sized for social stories. New graphic style every year.

**Stories (2025 and 2026).** Minutes listened; top 5 songs with play counts; top artists; top genres; top albums; top playlists; Intro Track (the first song of the year); Top Song Quiz (guess your number one before the reveal); Top Artist Sprint (how your top five moved month by month); Listening Age; Clubs and Sound Status (one of six behaviour types, each with an original illustration); Listening Archive (your most memorable days); Your Year as a Book (a generated title); Top Artist Trading Cards (shareable stat cards); Listening Receipts (tap a story to see exactly how you got there); Audio Twin and Fan Leaderboard (comparisons with other users); Time Machine (earlier years); Wrapped Party (a group game).

**Why it works.** Curiosity gap and anticipation; variable reward (you do not know your number one until it is revealed); storytelling instead of a chart; delight through novel motion; numbers framed positively; identity ("this is me") and the wish to stand out and belong at once; a final card built for sharing; humour that makes awkward results playful. Irrational Labs: the more sensitive the data, the more reassurance people need first, and the recap should say up front that it stays private unless shared. Fast Company: the 2024 edition's AI-heavy design was panned.

## 3. Mapping to a bank statement

The data a TD chequing statement gives: date (no time), description, amount, daily balance. Decoded merchant names and recurring series come from the existing pipeline. No categories (still a non-goal), no other users, no server.

| Spotify story                                             | Rewind card                                                                            | Data                             | Status                                          |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------- |
| Intro Track                                               | Your first purchase of the year                                                        | first debit in the loaded period | v1                                              |
| Minutes Listened                                          | Money moved: total out, total in, number of purchases, days you spent                  | ledger totals                    | v1                                              |
| Top Songs (with counts)                                   | Your top 5 places by visits                                                            | decoded name, count              | v1                                              |
| Top Artists                                               | Your top 5 places by money                                                             | decoded name, sum                | v1                                              |
| Top Song Quiz                                             | Guess your number one place                                                            | top 5 by visits, shuffled        | v1                                              |
| Top Artist Sprint                                         | The race: your top 5 month by month                                                    | monthly ranks                    | v1                                              |
| Top Playlists (on repeat)                                 | On repeat: your subscriptions and their yearly cost                                    | recurring series                 | v1                                              |
| Listening Archive                                         | Your biggest day, your longest no-spend streak                                         | daily sums                       | v1                                              |
| Clubs / Sound Status                                      | Your money personality, one of six, with an illustration                               | rule-based features              | v1                                              |
| Your Year as a Book                                       | Your year as a title                                                                   | template from the top places     | v1                                              |
| Listening Receipts                                        | Receipts: tap any figure to see the transactions behind it, and that they are verified | evidence rows, reconcile status  | v1, unique to Rewind                            |
| (none)                                                    | Verified: every number checked against the statement's balances                        | reconcile and chain              | v1, unique to Rewind                            |
| Summary share card                                        | Your Rewind card, story-sized, amounts hidden by default                               | all of the above                 | v1                                              |
| Trading Cards                                             | Place cards: one shareable card per top place                                          | per-place stats                  | v2                                              |
| Time Machine                                              | Year over year, when two years are loaded                                              | two ledgers                      | v2                                              |
| Listening Age, Audio Twin, Fan Leaderboard, Wrapped Party | comparisons with other people                                                          | needs a server                   | not planned: no backend, no telemetry (ADR-001) |
| Artist clips                                              | messages from merchants                                                                | none                             | not planned                                     |

**Money personality (six types, rules only).** Each type is a pure function of features with fixed thresholds, written and tested in `src/core/rewind/`. Draft list, to be settled in the issue: Creature of Habit (a large share of purchases at the top three places), Explorer (many distinct places), Weekend Spender (most spending on Saturday and Sunday), Subscription Collector (many recurring series), Steady Saver (money in exceeds money out by a margin), Big Day Spender (a few days carry most of the spending). Copy is warm and never judgmental.

**Tone.** Celebrate, do not scold. No "you wasted". Awkward numbers get humour or are left out.

## 4. Privacy and honesty rules

- Nothing leaves the browser; the network tests (AC-4) stay.
- The share card hides amounts by default (names, counts, percentages only); showing amounts is a visible switch.
- Every card that shows money says whether its statements are Verified; an unverified statement is labelled, never hidden.
- No invented comparisons with other people.
- Demo mode with a synthetic 12-month ledger, so anyone can try it without a statement.

## 5. Technical approach

- **Stats core:** `src/core/rewind/`, pure TypeScript, one function from a ledger to a `Rewind` value. Tests: example tests per card, fast-check properties (top places partition the ledger, totals equal the ledger to the cent, ranks are stable under input order).
- **Story player:** React, full-screen, tap, swipe, arrow keys, space to pause. Progress segments are CSS animations; the next card is shown on `animationend`, so no timers (ADR-022). `prefers-reduced-motion` turns auto-advance off and keeps tap.
- **Motion and look:** one visual system for all cards (bold display type, flat colour fields per card, own SVG illustrations), designed with the `taste-skill` run and checked at phone width.
- **Share images:** drawn on a `<canvas>` in the browser and saved as PNG through a data URL (CSP already allows `img-src data:`). No new dependency unless the owner approves one.
- **Accessibility:** every card readable by a screen reader in order; the quiz works by keyboard; axe scan stays clean.

## 6. Steps

**M10 Rewind: foundation**

1. ADR-034 and PRD rewrite: goals, personas, non-goals, acceptance criteria for Rewind; final product name.
2. Stats core: totals, top places by visits and by money, first purchase, biggest day, no-spend streak, busiest month and weekday, monthly ranks.
3. Money personality: six rule-based types, thresholds, copy.
4. Year title and quiz options from the stats.
5. A 12-month synthetic demo ledger that makes every card interesting.

**M11 Rewind: story experience**
6. Story player.
7. Cards A: intro, first purchase, money moved, top places by visits and by money.
8. Cards B: the race, on repeat, biggest day and streak, busiest weekday.
9. Quiz card.
10. Personality and year-title cards with illustrations.
11. Receipts and the Verified card.
12. Visual and motion system.

**M12 Rewind: share and launch**
13. Share card: story-sized PNG, amounts hidden by default.
14. Place trading cards.
15. First screen and README reframed, social image, deploy (#88), testers (#91).

Existing open issues: #108 (first-use experience) folds into step 15; #99 and #98 wait until after M12.

## 7. Risks

- **Still needs twelve downloads.** Curiosity is a stronger reason than analysis, but the friction stays. The demo must make people want their own.
- **Sensitive data.** People may enjoy it and still not share. Defaults stay private.
- **One bank.** TD chequing only. A recap that works for one account at one bank is a narrow launch.
- **Scope.** Spotify takes a year and a large team. v1 is twelve cards done well, not every Spotify story.
- **Trademark.** No Spotify name, logo, colours or layouts are copied; only the format (stories, reveals, a share card) is used.
