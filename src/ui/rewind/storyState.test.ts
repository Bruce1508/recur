import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { START, type StoryEvent, type StoryState, step } from "./storyState";

const play = (index: number, paused = false): StoryState => ({
  kind: "playing",
  index,
  paused,
});

describe("step", () => {
  test("starts on the first card, running", () => {
    expect(START).toEqual(play(0));
  });

  test("next moves on, and past the last card finishes", () => {
    expect(step(play(0), { type: "next" }, 3)).toEqual(play(1));
    expect(step(play(2), { type: "next" }, 3)).toEqual({ kind: "finished" });
  });

  test("back moves back, stays on the first card, and returns from the summary to the last card", () => {
    expect(step(play(2), { type: "back" }, 3)).toEqual(play(1));
    expect(step({ kind: "finished" }, { type: "back" }, 3)).toEqual(play(2));
  });

  test("back on the first card plays it again from the start", () => {
    const once = step(play(0, true), { type: "back" }, 3);
    expect(once).toEqual({ ...play(0), replay: 1 });
    expect(step(once, { type: "back" }, 3)).toEqual({ ...play(0), replay: 2 });
    expect(step(once, { type: "next" }, 3)).toEqual(play(1));
  });

  test("back from the summary returns to the last card", () => {
    expect(step({ kind: "finished" }, { type: "back" }, 3)).toEqual(play(2));
  });

  test("moving to another card resumes play", () => {
    expect(step(play(1, true), { type: "next" }, 3)).toEqual(play(2));
    expect(step(play(1, true), { type: "back" }, 3)).toEqual(play(0));
  });

  test("space pauses and resumes", () => {
    expect(step(play(1), { type: "togglePause" }, 3)).toEqual(play(1, true));
    expect(step(play(1, true), { type: "togglePause" }, 3)).toEqual(play(1));
  });

  test("leave goes to the summary", () => {
    expect(step(play(1), { type: "leave" }, 3)).toEqual({ kind: "finished" });
  });

  test("a finished progress segment advances only when it is the current card and play is running", () => {
    expect(step(play(1), { type: "ended", index: 1 }, 3)).toEqual(play(2));
    expect(step(play(1), { type: "ended", index: 0 }, 3)).toEqual(play(1));
    expect(step(play(1, true), { type: "ended", index: 1 }, 3)).toEqual(
      play(1, true),
    );
  });

  test("restart plays again from the first card", () => {
    expect(step({ kind: "finished" }, { type: "restart" }, 3)).toEqual(play(0));
  });

  test("any sequence of events keeps the card index inside the story", () => {
    const event = fc.oneof(
      fc.constantFrom<StoryEvent>(
        { type: "next" },
        { type: "back" },
        { type: "togglePause" },
        { type: "leave" },
        { type: "restart" },
      ),
      fc
        .integer({ min: -1, max: 6 })
        .map((index): StoryEvent => ({ type: "ended", index })),
    );
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        fc.array(event),
        (count, events) => {
          let s = START;
          for (const e of events) {
            s = step(s, e, count);
            if (s.kind === "playing") {
              expect(s.index).toBeGreaterThanOrEqual(0);
              expect(s.index).toBeLessThan(count);
            }
          }
        },
      ),
    );
  });
});
