import { useMemo, useRef, useState } from "react";
import { buildLedger } from "../../core/ledger";
import { BRANDS } from "../../core/merchant/brands";
import { labelMap } from "../../core/merchant/labels";
import type { LabelFile } from "../../core/merchant/types";
import { reconcile } from "../../core/reconcile";
import { detectRecurring } from "../../core/recurring/detect";
import { splitSingleCharge } from "../../core/recurring/split";
import {
  personalityFeatures,
  pickPersonality,
  trustedBalanceChange,
} from "../../core/rewind/personality";
import { buildRewind } from "../../core/rewind/stats";
import { yearTitle } from "../../core/rewind/story";
import type { ParsedStatement, Transaction } from "../../core/types";
import { rewindCards } from "./cards";
import { Receipts } from "./receipts";
import { ShareCard } from "./ShareCard";
import { StoryPlayer } from "./StoryPlayer";
import type { ShareInput } from "./shareImage";

/** The "Play your Rewind" entry point and the story it opens. */
export function Rewind({
  autoPlay,
  transactions,
  statements,
  verifiedStatementIds,
  labels,
}: {
  autoPlay: boolean;
  transactions: readonly Transaction[];
  statements: readonly ParsedStatement[];
  verifiedStatementIds: ReadonlySet<string>;
  labels: LabelFile;
}) {
  const [open, setOpen] = useState(autoPlay);
  const opener = useRef<HTMLButtonElement>(null);
  // Built only while the story is open: loading files must not pay for a story nobody plays (AC-9).
  const story = useMemo(() => {
    if (!open) return null;
    const ctx = { brands: BRANDS, labels: labelMap(labels) };
    const r = buildRewind(transactions, statements, ctx, verifiedStatementIds);
    const series = splitSingleCharge(detectRecurring(transactions, ctx)).main;
    if (!r) return null;
    const features = personalityFeatures(
      r,
      series.length,
      trustedBalanceChange(statements, buildLedger(statements)),
    );
    const type = pickPersonality(features);
    const cards = rewindCards(r, series, {
      personality: type ? { type, features } : null,
      checks: statements.map((s) => ({
        period: s.period,
        status: reconcile(s).status,
      })),
    });
    const share: ShareInput = {
      rewind: r,
      statementsVerified: statements.every(
        (s) => reconcile(s).status === "verified",
      ),
      title: yearTitle(r),
      ...(type ? { personality: type.name } : {}),
    };
    return { cards, share };
  }, [open, transactions, statements, verifiedStatementIds, labels]);
  const book = useMemo(
    () => ({
      byId: open ? new Map(transactions.map((t) => [t.id, t])) : new Map(),
      verifiedIds: verifiedStatementIds,
    }),
    [open, transactions, verifiedStatementIds],
  );
  if (transactions.length === 0) return null;

  return (
    <section className="rounded-3xl bg-blurple p-5 text-paper sm:p-8 print:hidden">
      <h2 className="font-display text-2xl font-extrabold">Your Rewind</h2>
      <p className="mt-2 max-w-prose">
        Your year as a story: one card at a time, every figure checked against
        your statements.
      </p>
      <button
        ref={opener}
        type="button"
        className="mt-4 min-h-11 rounded-pill bg-paper px-5 font-display font-extrabold text-ink outline-offset-2 hover:bg-mint-note focus-visible:outline-3 focus-visible:outline-paper"
        onClick={() => setOpen(true)}
      >
        Play your Rewind
      </button>
      {open && story && (
        <Receipts value={book}>
          <StoryPlayer
            cards={story.cards}
            summary={<ShareCard input={story.share} />}
            onClose={() => {
              setOpen(false);
              opener.current?.focus();
            }}
          />
        </Receipts>
      )}
    </section>
  );
}
