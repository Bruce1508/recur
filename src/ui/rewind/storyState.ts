/** The story player's states (#116): playing a card (running or paused), or the summary at the end. */
export type StoryState =
  | {
      readonly kind: "playing";
      readonly index: number;
      readonly paused: boolean;
      /** Counts "back" on the first card, so the view can start that card again. */
      readonly replay?: number;
    }
  | { readonly kind: "finished" };

export type StoryEvent =
  | { readonly type: "next" }
  | { readonly type: "back" }
  | { readonly type: "togglePause" }
  | { readonly type: "leave" }
  | { readonly type: "restart" }
  /** The current card's progress segment finished its CSS animation. */
  | { readonly type: "ended"; readonly index: number };

export const START: StoryState = { kind: "playing", index: 0, paused: false };

const at = (index: number): Extract<StoryState, { kind: "playing" }> => ({
  kind: "playing",
  index,
  paused: false,
});

/** Pure transition for a story of `count` cards. */
export function step(s: StoryState, e: StoryEvent, count: number): StoryState {
  switch (e.type) {
    case "restart":
      return START;
    case "leave":
      return { kind: "finished" };
    case "next":
      if (s.kind === "finished") return s;
      return s.index + 1 < count ? at(s.index + 1) : { kind: "finished" };
    case "back":
      if (s.kind === "finished") return at(Math.max(0, count - 1));
      if (s.index === 0) return { ...at(0), replay: (s.replay ?? 0) + 1 };
      return at(s.index - 1);
    case "togglePause":
      return s.kind === "playing" ? { ...s, paused: !s.paused } : s;
    case "ended":
      return s.kind === "playing" && !s.paused && s.index === e.index
        ? step(s, { type: "next" }, count)
        : s;
  }
}
