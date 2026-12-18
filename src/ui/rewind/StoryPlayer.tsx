import { type ReactNode, useReducer, useRef } from "react";
import { START, type StoryEvent, type StoryState, step } from "./storyState";

export interface StoryCard {
  readonly id: string;
  /** Read by screen readers as the card's name. */
  readonly title: string;
  /** Tailwind classes for the card's colour field. */
  readonly tone: string;
  readonly body: ReactNode;
  /** Waits for the reader (the quiz): no auto-advance. */
  readonly hold?: boolean;
}

/** Stable, so React calls it once per mount: opens the dialog as a modal (focus trap, inert page). */
function openModal(el: HTMLDialogElement | null): void {
  if (!el || el.open) return;
  el.showModal();
  el.querySelector<HTMLElement>("[data-testid=story-card]")?.focus();
}

/** Stable, so React calls it once per mount: gives the new element focus (the quiz reveal). */
export function focusOnMount(el: HTMLElement | null): void {
  el?.focus();
}

/** For the card section, keyed per card: take focus only when the focused element was removed, so focus never falls to the page and a button the reader is on keeps it. */
function focusIfLost(el: HTMLElement | null): void {
  const active = document.activeElement;
  if (el && (active === null || active === document.body)) el.focus();
}

const PILL =
  "min-h-11 min-w-11 rounded-pill px-4 font-display font-extrabold text-ink outline-offset-2 focus-visible:outline-3 focus-visible:outline-paper";
const CONTROL = `${PILL} bg-paper hover:bg-stone`;

/** Every way out closes the dialog first; its `close` event then calls `onClose` once the page is no longer inert. */
const closeDialog = (ev: { currentTarget: Element }) =>
  ev.currentTarget.closest("dialog")?.close();

const isControl = (t: EventTarget) =>
  t instanceof Element &&
  t.closest("button, a, input, label, [data-receipt]") !== null;

/**
 * Full-screen story (#116, AC-30). Tap the left third to go back and anywhere else to go on,
 * swipe, or use the arrow keys; space pauses; Escape goes to the summary and, from there, closes.
 * A card advances on its own when its progress segment's CSS animation ends; with
 * `prefers-reduced-motion` the segment does not animate, so nothing advances by itself.
 */
export function StoryPlayer({
  cards,
  summary,
  onClose,
}: {
  cards: readonly StoryCard[];
  /** Shown under the summary's buttons (the share card). */
  summary?: ReactNode;
  onClose: () => void;
}) {
  const [state, dispatch] = useReducer(
    (s: StoryState, e: StoryEvent) => step(s, e, cards.length),
    START,
  );
  const swipe = useRef<number | null>(null);
  const card = state.kind === "playing" ? cards[state.index] : undefined;

  return (
    <dialog
      ref={openModal}
      aria-label="Your Rewind"
      data-testid="story"
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-shadow p-0 text-ink backdrop:bg-shadow"
      onCancel={(ev) => {
        ev.preventDefault();
        if (state.kind === "finished") ev.currentTarget.close();
        else dispatch({ type: "leave" });
      }}
      onClose={onClose}
      onKeyDown={(ev) => {
        if (isControl(ev.target) && (ev.key === " " || ev.key === "Enter"))
          return;
        if (ev.key === "ArrowRight") dispatch({ type: "next" });
        else if (ev.key === "ArrowLeft") dispatch({ type: "back" });
        else if (ev.key === " ") {
          ev.preventDefault();
          dispatch({ type: "togglePause" });
        } else return;
      }}
    >
      <div className="mx-auto flex h-full max-w-md flex-col">
        <ol
          className="flex gap-1 px-3 pt-3"
          aria-label={
            state.kind === "playing"
              ? `Card ${state.index + 1} of ${cards.length}`
              : "Summary"
          }
        >
          {cards.map((c, i) => {
            const done =
              state.kind === "finished" ||
              (state.kind === "playing" && i < state.index);
            const current = state.kind === "playing" && i === state.index;
            return (
              <li
                key={c.id}
                className="h-1 flex-1 overflow-hidden rounded-pill bg-white/30"
              >
                {current && !c.hold ? (
                  <span
                    key={`${state.index}-${state.replay ?? 0}`}
                    data-testid="story-progress"
                    className="story-progress block h-full origin-left bg-white"
                    style={{
                      animationPlayState: state.paused ? "paused" : "running",
                    }}
                    onAnimationEnd={() => dispatch({ type: "ended", index: i })}
                  />
                ) : (
                  <span
                    className={`block h-full bg-white ${done || current ? "" : "scale-x-0"}`}
                  />
                )}
              </li>
            );
          })}
        </ol>

        <div className="flex items-center justify-end gap-2 px-3 pt-3">
          {state.kind === "playing" && !card?.hold && (
            <button
              type="button"
              className={CONTROL}
              aria-pressed={state.paused}
              onClick={() => dispatch({ type: "togglePause" })}
            >
              {state.paused ? "Play" : "Pause"}
            </button>
          )}
          <button type="button" className={CONTROL} onClick={closeDialog}>
            Close
          </button>
        </div>

        {/* Pointer gestures only add to the buttons and keys below; nothing depends on them. */}
        <section
          aria-live="polite"
          aria-label={card ? card.title : "Summary"}
          data-testid="story-card"
          key={state.kind === "playing" ? `card-${state.index}` : "summary"}
          ref={focusIfLost}
          tabIndex={-1}
          className={`m-3 flex flex-1 flex-col overflow-y-auto rounded-3xl p-6 ${card ? card.tone : "bg-white-sheet"}`}
          onPointerDown={(ev) => {
            swipe.current =
              ev.button !== 0 || isControl(ev.target) ? null : ev.clientX;
          }}
          onPointerUp={(ev) => {
            const start = swipe.current;
            swipe.current = null;
            if (start === null || state.kind !== "playing") return;
            const dx = ev.clientX - start;
            const box = ev.currentTarget.getBoundingClientRect();
            const back =
              Math.abs(dx) > 40
                ? dx > 0
                : ev.clientX < box.left + box.width / 3;
            dispatch({ type: back ? "back" : "next" });
          }}
        >
          <div className="story-enter my-auto">
            {card ? (
              card.body
            ) : (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-black">
                  That was your year.
                </h2>
                <p>
                  Close the story to see every transaction, the recurring list
                  and the downloads.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    className={`${PILL} bg-mint-note`}
                    onClick={() => dispatch({ type: "restart" })}
                  >
                    Watch again
                  </button>
                  <button
                    type="button"
                    className={`${PILL} bg-stone`}
                    onClick={closeDialog}
                  >
                    See the details
                  </button>
                </div>
                {summary}
              </div>
            )}
          </div>
        </section>

        {state.kind === "playing" && (
          <div className="flex justify-between gap-2 px-3 pb-3">
            <button
              type="button"
              className={CONTROL}
              onClick={() => dispatch({ type: "back" })}
            >
              Back
            </button>
            <button
              type="button"
              className={CONTROL}
              onClick={() => dispatch({ type: "next" })}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
