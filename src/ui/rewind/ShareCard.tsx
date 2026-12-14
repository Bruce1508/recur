import { useId, useState } from "react";
import {
  drawShareCard,
  PLACE_CARDS,
  placeCardLines,
  type ShareInput,
  type ShareLine,
  shareLines,
} from "./shareImage";

const COLOURS = { ground: "#5522fa", ink: "#f9f7f5" } as const;

/**
 * The share card (#123, AC-31): a preview, a switch that adds amounts (off every time the summary
 * opens), and a button that saves the PNG through a data URL. Nothing is sent anywhere.
 */
export function ShareCard({ input }: { input: ShareInput }) {
  const [showAmounts, setShowAmounts] = useState(false);
  const switchId = useId();
  const lines = shareLines({ ...input, showAmounts });

  return (
    <div className="space-y-3 rounded-2xl bg-blurple p-4 text-paper">
      <h3 className="font-display text-xl font-black">Your Rewind card</h3>
      <canvas
        key={showAmounts ? "amounts" : "no-amounts"}
        ref={drawPreview(lines)}
        role="img"
        aria-label={lines.map((l) => l.text).join(". ")}
        className="h-auto w-36 rounded-xl"
        data-testid="share-preview"
      />
      <div className="flex items-center gap-2">
        <input
          id={switchId}
          type="checkbox"
          role="switch"
          aria-checked={showAmounts}
          checked={showAmounts}
          onChange={(ev) => setShowAmounts(ev.currentTarget.checked)}
          className="h-5 w-5"
        />
        <label htmlFor={switchId}>Show amounts on the card</label>
      </div>
      <button
        type="button"
        className="min-h-11 rounded-pill bg-paper px-4 font-display font-extrabold text-ink outline-offset-2 focus-visible:outline-3 focus-visible:outline-paper"
        onClick={() => void save(lines, "my-rewind.png")}
      >
        Save the card (PNG)
      </button>
      <h4 className="font-display text-lg font-black">
        Cards for your top places
      </h4>
      <ul className="flex flex-wrap gap-2">
        {input.rewind.topByVisits.slice(0, PLACE_CARDS).map((place, i) => (
          <li key={place.name}>
            <button
              type="button"
              className="min-h-11 rounded-pill bg-paper px-4 font-display font-extrabold text-ink outline-offset-2 focus-visible:outline-3 focus-visible:outline-paper"
              onClick={() =>
                void save(
                  placeCardLines({ ...input, showAmounts }, place, i + 1),
                  `my-rewind-place-${i + 1}.png`,
                )
              }
            >
              Save card: {place.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One ref callback per line set: the canvas is keyed on the switch, so it redraws on each change. */
const drawPreview =
  (lines: readonly ShareLine[]) => (canvas: HTMLCanvasElement | null) => {
    if (canvas) drawShareCard(canvas, lines, COLOURS);
  };

async function save(
  lines: readonly ShareLine[],
  filename: string,
): Promise<void> {
  await Promise.all([
    document.fonts.load('900 84px "Nunito Sans"'),
    document.fonts.load('500 44px "DM Sans"'),
    document.fonts.load('700 34px "DM Sans"'),
  ]);
  const canvas = document.createElement("canvas");
  drawShareCard(canvas, lines, COLOURS);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = filename;
  link.click();
}
