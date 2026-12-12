import { useState } from "react";
import type { Quiz } from "../../core/rewind/story";
import { focusOnMount } from "./StoryPlayer";

const OPTION =
  "min-h-11 w-full rounded-2xl px-4 py-2 text-left font-display text-lg font-extrabold outline-offset-2 focus-visible:outline-3 focus-visible:outline-ink";

/**
 * "Guess your number one place" (#119, AC-26). Any answer, or Skip, reveals the number one; there
 * is no score. The reveal takes focus, so the story's keys keep working once the buttons are done.
 */
export function QuizCard({ quiz, visits }: { quiz: Quiz; visits: number }) {
  const [picked, setPicked] = useState<number | "skipped" | null>(null);
  const right = quiz.options[quiz.answer] ?? "";
  const answered = picked !== null;

  return (
    <div className="space-y-4">
      <h2
        className="font-display text-3xl font-black leading-tight tracking-tight"
        id="quiz-question"
      >
        Which place did you visit most?
      </h2>
      <ul className="space-y-2" aria-labelledby="quiz-question">
        {quiz.options.map((name, i) => {
          const isRight = answered && i === quiz.answer;
          const isWrong = picked === i && i !== quiz.answer;
          return (
            <li key={name}>
              <button
                type="button"
                className={`${OPTION} ${isRight ? "bg-ink text-paper" : isWrong ? "bg-salmon-wash line-through" : "bg-paper/80"}`}
                aria-pressed={picked === i}
                disabled={answered}
                onClick={() => setPicked(i)}
              >
                {name}
                {isRight && ": the number one"}
                {isWrong && " (not this one)"}
              </button>
            </li>
          );
        })}
      </ul>
      {answered ? (
        <p
          ref={focusOnMount}
          tabIndex={-1}
          role="status"
          className="rounded-2xl bg-paper/80 p-3 text-lg outline-none"
        >
          {picked === quiz.answer
            ? "You got it! "
            : picked === "skipped"
              ? ""
              : "Not quite, and that's fine. "}
          Your number one was <strong>{right}</strong>, with {visits} visit
          {visits === 1 ? "" : "s"}. Tap or press → to go on.
        </p>
      ) : (
        <button
          type="button"
          className="min-h-11 rounded-pill px-4 font-bold underline outline-offset-2 focus-visible:outline-3 focus-visible:outline-ink"
          onClick={() => setPicked("skipped")}
        >
          Skip and show me
        </button>
      )}
    </div>
  );
}
