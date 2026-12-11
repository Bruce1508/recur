---
name: ship-task
description: Ship one Recur roadmap task end to end through a pull request - branch, tests first, verify, PR, independent review, CI, squash-merge. Use for every implementation task in the current milestone.
argument-hint: "<task id, e.g. M0b-2> <short description>"
---

# Ship one task

Follow these steps in order. Do not skip one because the change looks small.

1. **Scope.** Read `docs/internal/PROGRESS.md` and the task's milestone in `docs/internal/ROADMAP.md`. If the task needs the owner (real statements, fixture review, manual checks, accounts, launch posts, a dependency outside `.claude/hooks/approved-deps.json`), add it to "Waiting on the owner" in `docs/internal/PROGRESS.md` and stop.
2. **Branch.** `git switch main && git pull --ff-only && git switch -c <milestone>/<nn>-<slug>` (for example `m1/03-normalize`).
3. **Research gate.** A new library API or dependency: check `docs/RESEARCH.md` first, then Context7 or `npm view <pkg> version license engines peerDependencies`. Record findings in `docs/RESEARCH.md`.
4. **State the intended behaviour** before coding, in the PR body draft or the branch notes: for UI, a short list of user-visible states and the transitions between them; for `src/core/`, the invariants. At step 8 compare the result against that list.
5. **Tests first** for anything in `src/core/`: write the failing test, run it, see it fail for the right reason, then implement. Logic with invariants (`parse`, `reconcile`, ledger, money) also needs a fast-check property test, not only examples.
6. **Doubt pass.** If the change touches `src/core/reconcile.ts` or `src/core/parse/`, run `agent-skills:doubt-driven-development` first (skip its external-CLI second opinion) and fix what it finds before verifying.
7. **Verify.** `npm run verify` must pass. Before `verify` exists (early M0b), run the scripts that do exist and say which ones.
8. **Read your own diff.** `git diff main...HEAD`. Remove debug output and unrelated changes. Compare it with the step 4 list. Update `docs/internal/PROGRESS.md` (task status, evidence, one session-log line) in this same branch. The log line also records the previous merged PR's review rounds and whether its CI failed on the first run (this PR's own are only known after it merges).
9. **UI evidence.** A change to `src/ui/` needs a Playwright screenshot of the final state of each affected state, taken from synthetic PDFs or CSVs only, never a real statement. Commit it under `docs/internal/evidence/` (`test-results/` is gitignored) and link the path in the PR.
10. **Commit and open the PR.** Small commits, one concern each, imperative subject. `git push origin HEAD`, then `gh pr create` using `.github/pull_request_template.md`: task id, acceptance criteria, the exact verification commands with their result lines, the skills used (or the reason a routed skill was skipped) and the evidence. Run `gh` as `echo start && gh ...` with the sandbox disabled (ADR-031: a standalone `gh` call fails with an x509 error), pass the PR body with `--body-file`, and run `git push origin HEAD`, `git fetch` and `git pull` as their own commands.
11. **Independent review.** Run the `reviewer` subagent with the PR number. Use model `opus` instead of the default when the PR touches `src/core/parse/`, `src/core/reconcile.ts`, CSP, file handling or `.claude/`. Also run `ecc:security-reviewer` when it touches CSP, `src/pdf/`, CSV export or file handling.
12. **Fix.** Address blocking findings with new commits, re-run `npm run verify`, push, and re-review. Stop after two rounds that still have blocking findings: leave the PR open, record why in `docs/internal/PROGRESS.md`, and report.
13. **CI and merge.** `gh pr checks <n> --watch --fail-fast`. When CI is green and the verdict is APPROVE: `gh pr merge <n> --squash --delete-branch --match-head-commit <sha>`, where `<sha>` is the commit CI and the review checked (`gh pr view <n> --json headRefOid`). Never use `--admin`. Run each `gh` call in the form given in step 10, one `gh` command per call.
14. **Report** in two or three lines: PR link, what was verified, what is next.

Stop and report instead of continuing when the same task fails twice, a test can only pass by weakening it, or a decision in `docs/DECISIONS.md` would have to change without a new ADR.

One task at a time: do not run tasks in parallel until about five consecutive PRs have merged after a single review round.
