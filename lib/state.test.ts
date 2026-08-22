import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  acceptProposals,
  addAction,
  addProject,
  emptyProject,
  normalizeProject,
  removeProject,
  rolloverWeek,
  setGoal,
} from "./state";
import type { Project } from "./types";

function projectAt(week: string): Project {
  const p = emptyProject("Test", new Date(2026, 7, 17));
  return { ...p, thisWeek: { isoWeek: week, actions: p.thisWeek.actions } };
}

describe("state lock", () => {
  it("setGoal ignores index 3 so a fourth goal cannot be stored", () => {
    const p = emptyProject("Test");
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
    assert.ok(Array.isArray(p.notes));
  });

  it("a new ISO week archives last week and starts empty", () => {
    let p = projectAt("2026-W33");
    p = addAction(p, "Finish last week's note");
    const next = rolloverWeek(p, new Date(2026, 7, 17));
    assert.equal(next.thisWeek.isoWeek, "2026-W34");
    assert.equal(next.thisWeek.actions.length, 0);
    assert.equal(next.weekArchive["2026-W33"]?.length, 1);
    assert.equal(next.weekArchive["2026-W33"][0].title, "Finish last week's note");
  });

  it("acceptProposals only appends This Week actions", () => {
    const p = emptyProject("Test");
    const next = acceptProposals(p, [
      { title: "Write the refusal test", why: "The lock is the product." },
    ]);
    assert.equal(next.thisWeek.actions.length, 1);
    assert.deepEqual(next.goals, p.goals);
    assert.equal(next.pendingProposals, null);
  });

  it("addProject starts empty with no fake companies", () => {
    const next = addProject({ projects: [], selectedProjectId: "" }, "Website");
    assert.equal(next.projects.length, 1);
    assert.equal(next.projects[0].name, "Website");
    assert.deepEqual(next.projects[0].goals, ["", "", ""]);
  });

  it("removeProject drops the project and clears selection if it was open", () => {
    let state = addProject({ projects: [], selectedProjectId: "" }, "Keep");
    state = addProject(state, "Gone");
    const gone = state.projects.find((p) => p.name === "Gone");
    assert.ok(gone);
    const next = removeProject(state, gone.id);
    assert.equal(next.projects.length, 1);
    assert.equal(next.projects[0].name, "Keep");
    assert.equal(next.selectedProjectId, next.projects[0].id);
  });
});
