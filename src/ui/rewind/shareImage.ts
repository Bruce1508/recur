import { formatCents } from "../../core/money";
import type { Place, Rewind } from "../../core/rewind/stats";

/** A story-sized image (#123, AC-31). */
export const SHARE_SIZE = { width: 1080, height: 1920 } as const;

export interface ShareInput {
  readonly rewind: Rewind;
  readonly title: string;
  readonly personality?: string;
  /** Every loaded statement reconciled as Verified (the Verified card's answer). */
  readonly statementsVerified: boolean;
}

export interface ShareLine {
  readonly text: string;
  readonly style: "title" | "big" | "body" | "small";
}

/**
 * What the share card says. Without `showAmounts` it holds names, counts and words only, never a
 * money figure (AC-31); the switch adds money out and the top place's spending.
 */
export function shareLines(
  input: ShareInput & { readonly showAmounts: boolean },
): ShareLine[] {
  const { rewind: r, title, personality, showAmounts } = input;
  const lines: ShareLine[] = [
    { text: "My Rewind", style: "small" },
    { text: title, style: "title" },
  ];
  if (personality) lines.push({ text: personality, style: "big" });
  if (r.topByVisits.length > 0) {
    lines.push({ text: "My top places", style: "small" });
    for (const [i, p] of r.topByVisits.slice(0, 3).entries())
      lines.push({
        text: `${i + 1}. ${p.name}, ${p.visits} visit${p.visits === 1 ? "" : "s"}`,
        style: "body",
      });
  }
  lines.push({
    text: `${r.spendingLines} purchase${r.spendingLines === 1 ? "" : "s"} on ${r.spendingDays} day${r.spendingDays === 1 ? "" : "s"}`,
    style: "body",
  });
  if (r.noSpendStreak && r.noSpendStreak.days > 1)
    lines.push({
      text: `${r.noSpendStreak.days} days in a row without spending`,
      style: "body",
    });
  const top = r.topByMoney[0];
  if (showAmounts) {
    lines.push({
      text: `${formatCents(r.moneyOut.value)} went out`,
      style: "big",
    });
    if (top)
      lines.push({
        text: `Most at ${top.name}: ${formatCents(top.money)}`,
        style: "body",
      });
  }
  const verified =
    input.statementsVerified &&
    r.moneyOut.verified &&
    r.moneyIn.verified &&
    r.places.every((p) => p.verified);
  lines.push(footer(verified));
  return lines;
}

const footer = (verified: boolean): ShareLine => ({
  text: verified
    ? "Checked against my statements. Made on my device."
    : "Not every statement checked out. Made on my device.",
  style: "small",
});

/** How many places get a card of their own: the story's top places by visits. */
export const PLACE_CARDS = 3;

/**
 * One place's trading card (#124): its name, rank and visits from the same `Place` the story shows.
 * Money appears only with `showAmounts`, as on the share card (AC-31).
 */
export function placeCardLines(
  input: ShareInput & { readonly showAmounts: boolean },
  place: Place,
  rank: number,
): ShareLine[] {
  const lines: ShareLine[] = [
    { text: `My Rewind, top place ${rank}`, style: "small" },
    { text: place.name, style: "title" },
    {
      text: `${place.visits} visit${place.visits === 1 ? "" : "s"}`,
      style: "big",
    },
  ];
  if (input.showAmounts)
    lines.push({
      text: `${formatCents(place.money)} spent there`,
      style: "body",
    });
  lines.push(footer(input.statementsVerified && place.verified));
  return lines;
}

const FONT = {
  title: '900 84px "Nunito Sans", sans-serif',
  big: '900 64px "Nunito Sans", sans-serif',
  body: '500 44px "DM Sans", sans-serif',
  small: '700 34px "DM Sans", sans-serif',
} as const;
const LEADING = { title: 92, big: 72, body: 58, small: 46 } as const;
const MARGIN = 96;

/** Draws the lines onto a canvas of SHARE_SIZE. Text only, through `fillText`: no markup, no outside image. */
export function drawShareCard(
  canvas: HTMLCanvasElement,
  lines: readonly ShareLine[],
  colours: { readonly ground: string; readonly ink: string },
): void {
  canvas.width = SHARE_SIZE.width;
  canvas.height = SHARE_SIZE.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = colours.ground;
  ctx.fillRect(0, 0, SHARE_SIZE.width, SHARE_SIZE.height);
  ctx.fillStyle = colours.ink;
  ctx.textBaseline = "top";
  const width = SHARE_SIZE.width - 2 * MARGIN;
  const laid = lines.map((line) => {
    ctx.font = FONT[line.style];
    return { line, rows: wrap(ctx, line.text, width) };
  });
  const gap = (l: ShareLine) => (l.style === "small" ? 12 : 36);
  const height = laid.reduce(
    (h, { line, rows }) => h + rows.length * LEADING[line.style] + gap(line),
    0,
  );
  let y = Math.max(MARGIN, (SHARE_SIZE.height - height) / 2);
  for (const { line, rows } of laid) {
    ctx.font = FONT[line.style];
    for (const row of rows) {
      ctx.fillText(row, MARGIN, y);
      y += LEADING[line.style];
    }
    y += gap(line);
  }
}

function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
): string[] {
  const rows: string[] = [];
  let row = "";
  for (const word of text.split(" ")) {
    const next = row === "" ? word : `${row} ${word}`;
    if (row !== "" && ctx.measureText(next).width > width) {
      rows.push(row);
      row = word;
    } else row = next;
  }
  if (row !== "") rows.push(row);
  return rows;
}
