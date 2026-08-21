import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  acceptProposals,
  addAction,
  defaultState,
  normalizeProject,
  rolloverWeek,
  setGoal,
} from "./state";
import type { Project } from "./types";

function projectAt(week: string): Project {
  const state = defaultState(new Date(2026, 7, 17)); // 2026-W34
  const p = state.projects[0];
  return { ...p, thisWeek: { isoWeek: week, actions: p.thisWeek.actions } };
}

describe("state lock", () => {
  it("setGoal ignores index 3 so a fourth goal cannot be stored", () => {
    const p = defaultState().projects[0];
    const next = setGoal(p, 3, "Enterprise SSO");
    assert.deepEqual(next.goals, ["", "", ""]);
    assert.equal(next.goals.length, 3);
  });

  it("normalizeProject drops a 4th goal if someone hand-edits storage", () => {
    const raw = {
      id: "p1",
      name: "Home",
      vision: "Stay in the week",
      goals: ["A", "B", "C", "D"],
      thisWeek: { isoWeek: "2026-W34", actions: [] },
    };
    const p = normalizeProject(raw, new Date(2026, 7, 17));
    assert.ok(p);
    assert.deepEqual(p.goals, ["A", "B", "C"]);
    assert.equal(p.goals.length, 3);
  });

  it("a new ISO week archives last week and starts empty", () => {
    let p = projectAt("2026-W33");
    p = addAction(p, "Finish last week's note");
    const next = rolloverWeek(p, new Date(2026, 7, 17)); // 2026-W34
    assert.equal(next.thisWeek.isoWeek, "2026-W34");
    assert.equal(next.thisWeek.actions.length, 0);
    assert.equal(next.weekArchive["2026-W33"]?.length, 1);
    assert.equal(next.weekArchive["2026-W33"][0].title, "Finish last week's note");
  });

  it("acceptProposals only appends This Week actions", () => {
    const p = defaultState().projects[0];
    const next = acceptProposals(p, [
      { title: "Write the refusal test", why: "The lock is the product." },
    ]);
    assert.equal(next.thisWeek.actions.length, 1);
    assert.deepEqual(next.goals, p.goals);
    assert.equal(next.pendingProposals, null);
  });
});
