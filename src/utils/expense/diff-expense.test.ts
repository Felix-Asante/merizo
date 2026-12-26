import assert from "node:assert/strict";
import { test } from "node:test";
import { describeLogEntry } from "@/utils/activity-log";
import { diffExpense } from "./diff-expense";

const base = {
  title: "Food",
  amount: 10,
  date: "2026-01-31",
  note: null,
  category: null,
  paidById: "a",
  splits: [
    { memberId: "a", amount: 5 },
    { memberId: "b", amount: 5 },
  ],
};

test("no changes when only the order or an empty note differs", () => {
  assert.deepEqual(
    diffExpense(base, { ...base, note: "", splits: [...base.splits].reverse() }),
    [],
  );
});

test("changes are listed and readable", () => {
  const changes = diffExpense(base, {
    ...base,
    amount: 12,
    category: "food",
    paidById: "b",
    splits: [{ memberId: "a", amount: 12 }],
  });
  const { text, changes: lines } = describeLogEntry(
    {
      id: "1",
      actorId: "a",
      action: "expense_edited",
      data: { title: "Food", changes },
      createdAt: new Date(),
    },
    new Map([["a", "Ann"], ["b", "Bo"]]),
    "USD",
  );
  assert.equal(text, 'Ann edited "Food"');
  assert.deepEqual(lines, [
    "Amount: $10.00 → $12.00",
    "Category: none → Food & drink",
    "Paid by: Ann → Bo",
    "Split changed",
  ]);
});
