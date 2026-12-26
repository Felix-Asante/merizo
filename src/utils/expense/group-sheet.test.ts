import assert from "node:assert/strict";
import { test } from "node:test";
import type { CellObject } from "write-excel-file/node";
import { buildGroupSheet, type SheetEntry } from "./group-sheet";

const entry: SheetEntry = {
  type: "Expense",
  date: "2026-12-01",
  title: "=1+1",
  category: "Food & drink",
  amount: 1234.5,
  paidBy: "Ann",
  paidTo: null,
  note: "a\u0001b",
  shares: new Map([["a", 1234.5]]),
};
const members = [
  { id: "a", name: "Ann" },
  { id: "b", name: "Bo" },
];

test("titles stay text and every row fits the columns", () => {
  const { rows, columns } = buildGroupSheet([entry], members, "MAD", 2);
  const cells = rows[1] as (CellObject | null)[];
  assert.equal(rows[0].length, columns.length);
  assert.equal(cells.length, columns.length);
  assert.equal(cells[2]?.value, "=1+1");
  assert.equal(cells[2]?.type, String);
  assert.equal(cells[6]?.format, "#,##0.00");
  assert.equal(cells[7]?.value, 1234.5);
  assert.equal(cells[8], null);
  assert.equal(cells[9]?.value, "a b");
});

test("columns are as wide as their longest text, up to a limit", () => {
  const { columns } = buildGroupSheet(
    [{ ...entry, title: "x".repeat(20), note: "y".repeat(500) }],
    members,
    "JPY",
    0,
  );
  assert.equal(columns[2].width, 23);
  assert.equal(columns.at(-1)?.width, 45);
});
