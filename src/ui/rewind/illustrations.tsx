import type { ReactNode } from "react";
import type { PersonalityId } from "../../core/rewind/personality";

/** Text alternatives, one per illustration (#120). */
export const ILLUSTRATION_ALT: Record<PersonalityId, string> = {
  habit: "A coffee cup circled by an arrow that loops back to it",
  explorer: "A winding path with map pins along it",
  subscriptions: "A stack of cards, each with a repeat arrow",
  saver: "A jar filling up with coins",
  bigDay: "A burst of confetti around one star",
  weekend: "A sun rising over two days marked S and S",
  allRounder: "A circle split into many even slices",
};

const ART: Record<PersonalityId, ReactNode> = {
  habit: (
    <>
      <circle
        cx="60"
        cy="60"
        r="46"
        className="fill-none stroke-blurple"
        strokeWidth="6"
        strokeDasharray="230 60"
      />
      <path d="M100 44l8 14-16 2z" className="fill-blurple" />
      <rect x="40" y="48" width="34" height="32" rx="6" className="fill-ink" />
      <path
        d="M74 56h6a7 7 0 010 14h-6"
        className="fill-none stroke-ink"
        strokeWidth="5"
      />
      <path
        d="M50 38c0-6 6-6 6-12M60 38c0-6 6-6 6-12"
        className="fill-none stroke-rose-deep"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  explorer: (
    <>
      <path
        d="M14 98c20-10 14-36 38-40s20-30 54-38"
        className="fill-none stroke-ink"
        strokeWidth="5"
        strokeDasharray="8 7"
        strokeLinecap="round"
      />
      {[
        [18, 84],
        [54, 52],
        [100, 22],
      ].map(([x = 0, y = 0]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path d="M0 0c-9-12-9-20 0-20s9 8 0 20z" className="fill-rose-deep" />
          <circle cy="-13" r="3.5" className="fill-paper" />
        </g>
      ))}
    </>
  ),
  subscriptions: (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${22 + i * 10} ${70 - i * 18})`}>
          <rect
            width="62"
            height="38"
            rx="7"
            className={i === 2 ? "fill-blurple" : "fill-ink"}
          />
          <path
            d="M20 19a11 11 0 1 1 11 11"
            className="fill-none stroke-paper"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path d="M31 25l0 10-8-4z" className="fill-paper" />
        </g>
      ))}
    </>
  ),
  saver: (
    <>
      <path
        d="M36 30h48v8c10 6 12 18 12 30v28a10 10 0 0 1-10 10H34a10 10 0 0 1-10-10V68c0-12 2-24 12-30z"
        className="fill-none stroke-ink"
        strokeWidth="5"
      />
      {[86, 74, 62].map((y, i) => (
        <ellipse
          key={y}
          cx={60 + (i % 2) * 6}
          cy={y}
          rx="18"
          ry="6"
          className="fill-blurple"
        />
      ))}
      <circle cx="60" cy="16" r="9" className="fill-rose-deep" />
    </>
  ),
  bigDay: (
    <>
      <path
        d="M60 30l8 18 20 2-15 13 5 20-18-11-18 11 5-20-15-13 20-2z"
        className="fill-blurple"
      />
      {[
        [20, 24, "fill-rose-deep"],
        [98, 30, "fill-ink"],
        [16, 92, "fill-ink"],
        [100, 96, "fill-rose-deep"],
        [60, 106, "fill-blurple"],
      ].map(([x, y, c]) => (
        <rect
          key={`${x}-${y}`}
          x={Number(x)}
          y={Number(y)}
          width="9"
          height="9"
          rx="2"
          className={String(c)}
          transform={`rotate(30 ${x} ${y})`}
        />
      ))}
    </>
  ),
  weekend: (
    <>
      <circle cx="60" cy="58" r="22" className="fill-rose-deep" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <rect
          key={a}
          x="58"
          y="20"
          width="4"
          height="10"
          rx="2"
          className="fill-rose-deep"
          transform={`rotate(${a} 60 58)`}
        />
      ))}
      <rect x="14" y="84" width="92" height="4" rx="2" className="fill-ink" />
      <text
        x="34"
        y="110"
        className="fill-ink font-display"
        fontSize="20"
        fontWeight="900"
      >
        S
      </text>
      <text
        x="74"
        y="110"
        className="fill-ink font-display"
        fontSize="20"
        fontWeight="900"
      >
        S
      </text>
    </>
  ),
  allRounder: (
    <>
      {[0, 60, 120, 180, 240, 300].map((a, i) => (
        <path
          key={a}
          d="M60 60L60 18A42 42 0 0 1 96.4 39z"
          className={["fill-blurple", "fill-rose-deep", "fill-ink"][i % 3]}
          transform={`rotate(${a} 60 60)`}
        />
      ))}
      <circle cx="60" cy="60" r="12" className="fill-paper" />
    </>
  ),
};

/** Original art drawn for Rewind in its own palette; no third-party artwork. */
export function Illustration({ id }: { id: PersonalityId }) {
  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label={ILLUSTRATION_ALT[id]}
      className="h-32 w-32"
    >
      {ART[id]}
    </svg>
  );
}
