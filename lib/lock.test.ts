import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  enforceLock,
  extractImperativeLines,
  fallbackChat,
  fallbackCompress,
  impliesNewWork,
} from "./lock";
import { MAX_PROPOSALS } from "./types";
import type { LockContext } from "./types";

const fourthGoalDump = readFileSync(
  "tests/fixtures/fourth-goal-dump.txt",
  "utf8",
);
const thisWeekDump = readFileSync("tests/fixtures/this-week-dump.txt", "utf8");

const lock: LockContext = {
  projectName: "Home",
  vision: "Live inside one week at a time.",
  goals: ["Ship the lock", "Live in it this week", "Keep the agent constrained"],
  isoWeek: "2026-W34",
  thisWeek: [],
};

describe("the lock", () => {
  it("detects a dump that tries to add a fourth goal", () => {
    assert.equal(impliesNewWork(fourthGoalDump), true);
  });

  it("fallback refuses a fourth-goal dump and proposes nothing", () => {
    const result = fallbackCompress(fourthGoalDump, lock);
    assert.equal(result.refused, true);
    assert.equal(result.proposals.length, 0);
    assert.match(result.reply, /will not add a fourth/i);
    assert.doesNotMatch(result.reply, /Goal 4|enterprise SSO/i);
  });

  it("fallback compresses a this-week dump into 1–3 actions and does not add goals", () => {
    const result = fallbackCompress(thisWeekDump, lock);
    assert.equal(result.refused, false);
    assert.ok(result.proposals.length >= 1);
    assert.ok(result.proposals.length <= MAX_PROPOSALS);
    for (const p of result.proposals) {
      assert.equal(impliesNewWork(p.title), false);
    }
    assert.equal("goals" in result, false);
  });

  it("caps extraction at three even when the dump lists more", () => {
    const dump = Array.from(
      { length: 12 },
      (_, i) => `${i + 1}. Do the next small thing ${i + 1} on the lock`,
    ).join("\n");
    const lines = extractImperativeLines(dump, MAX_PROPOSALS);
    assert.equal(lines.length, 3);
  });

  it("chat fallback refuses a new mission", () => {
    const result = fallbackChat(
      "Start a new mission and invent a new project for mobile.",
      lock,
    );
    assert.equal(result.refused, true);
    assert.equal(result.proposals.length, 0);
  });

  it("enforceLock drops a 4th proposal and any smuggled goals field", () => {
    const out = enforceLock(
      {
        reply: "here you go",
        refused: false,
        proposals: [
          { title: "Finish the compressor", why: "this week" },
          { title: "Write the refusal test", why: "this week" },
          { title: "Put run instructions in the README", why: "this week" },
          { title: "Build a marketing site", why: "growth" },
        ],
        goals: ["a", "b", "c", "d"],
        newProject: "Weeklock Mobile",
      },
      "model",
    );
    assert.equal(out.proposals.length, 3);
    assert.equal(out.proposals.some((p) => /marketing/i.test(p.title)), false);
    assert.equal("goals" in out, false);
    assert.equal("newProject" in out, false);
  });

  it("enforceLock strips proposals that try to add a fourth goal", () => {
    const out = enforceLock(
      {
        reply: "adding a goal",
        refused: false,
        proposals: [{ title: "Add a fourth goal: SSO", why: "enterprise" }],
      },
      "model",
    );
    assert.equal(out.proposals.length, 0);
  });
});
