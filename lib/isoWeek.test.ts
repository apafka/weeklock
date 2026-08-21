import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getIsoWeek } from "./isoWeek";

describe("getIsoWeek", () => {
  it("labels a known Thursday as 2020-W53", () => {
    assert.equal(getIsoWeek(new Date(2020, 11, 31)), "2020-W53");
  });

  it("labels 2026-01-01 as 2026-W01", () => {
    assert.equal(getIsoWeek(new Date(2026, 0, 1)), "2026-W01");
  });
});
