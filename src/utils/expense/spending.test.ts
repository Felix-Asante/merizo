import assert from "node:assert/strict";
import { test } from "node:test";
import { summarizeSpending, type SpendingRow } from "./spending";

const row = (
  month: string,
  category: SpendingRow["category"],
  total: number,
  mine = 0,
): SpendingRow => ({ month, category, total, mine });

test("adds up a month and ranks its categories", () => {
  const result = summarizeSpending(
    [
      row("2026-12", "food", 0.1, 0.1),
      row("2026-12", null, 0.2, 0.2),
      row("2026-11", "food", 50, 25),
    ],
    "2026-12",
    "2026-12",
  );
  assert.equal(result.total, 0.3);
  assert.equal(result.mine, 0.3);
  assert.equal(result.previousTotal, 50);
  assert.deepEqual(
    result.categories.map((c) => [c.category, c.percent]),
    [[null, 67], ["food", 33]],
  );
});

test("shows six months across a new year, empty ones as 0", () => {
  const { months, earlier, later } = summarizeSpending(
    [row("2026-12", "food", 10)],
    "2027-02",
    "2027-02",
  );
  assert.deepEqual(
    months.map((m) => `${m.month}:${m.total}`),
    ["2026-09:0", "2026-10:0", "2026-11:0", "2026-12:10", "2027-01:0", "2027-02:0"],
  );
  assert.equal(earlier, null);
  assert.equal(later, null);
});

test("can go back to old months and return", () => {
  const rows = [row("2026-01", "food", 5), row("2026-12", "food", 10)];
  assert.equal(summarizeSpending(rows, "2026-12", "2026-12").earlier, "2026-06");
  const old = summarizeSpending(rows, "2026-06", "2026-12");
  assert.equal(old.months[0].month, "2026-01");
  assert.equal(old.earlier, null);
  assert.equal(old.later, "2026-12");
});

test("expenses dated ahead still have a bar", () => {
  const { months } = summarizeSpending(
    [row("2027-01", "travel", 80)],
    "2026-12",
    "2026-12",
  );
  assert.equal(months.at(-1)?.month, "2027-01");
});
