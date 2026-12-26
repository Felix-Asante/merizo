import assert from "node:assert/strict";
import { test } from "node:test";
import { describeWeek, getWeekStart } from "./weekly-summary";

test("weeks start on Monday, also across months and years", () => {
  const start = (iso: string) => getWeekStart(new Date(iso)).toISOString();
  assert.equal(start("2026-12-28T00:00:00Z"), "2026-12-28T00:00:00.000Z");
  assert.equal(start("2026-12-27T23:59:59Z"), "2026-12-21T00:00:00.000Z");
  assert.equal(start("2027-01-02T12:00:00Z"), "2026-12-28T00:00:00.000Z");
});

test("a group only shows up when there's something to say", () => {
  const none = { youOwe: 0, youAreOwed: 0, net: 0 };
  assert.equal(describeWeek(none, 0, 0, "USD"), null);
  assert.equal(
    describeWeek({ youOwe: 5, youAreOwed: 0, net: -5 }, 2, 1, "USD"),
    "You owe $5.00. 1 payment to confirm. 2 new expenses.",
  );
});
