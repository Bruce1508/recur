// Run: node --test .claude/hooks/guard.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { check } from "./guard.mjs";

const run = (tool_name, tool_input, branch = "m0/02-scaffold") =>
  check({ tool_name, tool_input }, { projectDir: "/p", branch });
const bash = (command, branch) => run("Bash", { command }, branch);

test("statements and private/ may be read and edited (ADR-029)", () => {
  assert.equal(run("Read", { file_path: "/p/private/a.pdf" }), null);
  assert.equal(run("Read", { file_path: "/h/Statements/a.pdf" }), null);
  assert.equal(run("Edit", { file_path: "/h/Statements/notes.txt" }), null);
  assert.equal(run("Glob", { pattern: "private/**" }), null);
  assert.equal(bash("cat ~/Statements/a.txt"), null);
  assert.equal(run("mcp__plugin_playwright_playwright__browser_navigate", { url: "file:///h/Statements/a.pdf" }), null);
});

test("main is reachable only through PRs", () => {
  assert.ok(bash("git push origin main"));
  assert.ok(bash("git push origin HEAD:main"));
  assert.ok(bash("git push --force origin m0/x"));
  assert.ok(bash("git push", "main"));
  assert.ok(bash("gh pr merge 3 --squash --admin"));
  assert.ok(bash("gh api -X DELETE repos/a/b/branches/main/protection"));
  assert.ok(bash("gh repo edit --visibility private"));
  assert.equal(bash("git push -u origin m0/02-scaffold"), null);
  assert.equal(bash("git push"), null);
  assert.equal(bash("gh pr merge 3 --squash --delete-branch"), null);
});

test("only pre-approved dependencies install", () => {
  assert.ok(bash("npm install left-pad"));
  assert.ok(bash("cd /p && npm install evil@1.0.0"));
  assert.ok(bash("npx cowsay hi"));
  assert.ok(bash("npm init playwright@latest"));
  assert.equal(bash("npm install -D --save-exact vitest@5.1.0 @vitest/coverage-v8@5.1.0"), null);
  assert.equal(bash("npm create vite@8 recur -- --template react-ts"), null);
  assert.equal(bash("npx vitest run"), null);
  assert.equal(bash("npm ci && npm run verify"), null);
});
