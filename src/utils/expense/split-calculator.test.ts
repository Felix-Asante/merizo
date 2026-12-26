import assert from "node:assert/strict";
import { test } from "node:test";
import { expenseSchema } from "@/validation/expense-validation";
import {
  calculateSplits,
  distributeEvenly,
  getGroupAmounts,
  normalizeSplitsToTotal,
} from "./split-calculator";

const ids = ["a", "b", "c", "d", "e", "f", "g"];

const expense = (over: object) => ({
  title: "Rent",
  category: "food",
  amount: 100,
  date: "2026-01-31",
  paidById: "a",
  participantIds: ["a", "b", "c"],
  splitMethod: "equal",
  customSplits: {},
  ...over,
});

test("even splits pass validation for any group size", () => {
  for (let n = 1; n <= ids.length; n++) {
    const participantIds = ids.slice(0, n);
    for (const amount of [100, 10, 0.05, 4.35, 1234.56]) {
      for (const splitMethod of ["exact", "percentage"]) {
        const customSplits = distributeEvenly(
          splitMethod === "exact" ? amount : 100,
          participantIds,
        );
        const result = expenseSchema.safeParse(
          expense({ amount, participantIds, splitMethod, customSplits }),
        );
        assert.ok(result.success, `${splitMethod} ${amount} / ${n}`);
      }
    }
  }
});

test("saved splits add up to the expense", () => {
  for (let n = 1; n <= ids.length; n++) {
    const splits = normalizeSplitsToTotal(
      calculateSplits(100, ids.slice(0, n), "equal", {}),
      100,
    );
    const cents = splits.reduce((sum, s) => sum + Math.round(s.amount * 100), 0);
    assert.equal(cents, 10000);
  }
});

test("bad expenses are rejected", () => {
  for (const over of [
    { amount: -5 },
    { amount: 1.234 },
    { participantIds: ["a", "a"] },
    { splitMethod: "exact", customSplits: { a: 10, b: 10, c: 10 } },
    { splitMethod: "exact", customSplits: { a: 150, b: -50, c: 0 } },
    { splitMethod: "shares", customSplits: { a: 0, b: 0, c: 0 } },
    { splitMethod: "shares", customSplits: { a: 1.5, b: 1, c: 1 } },
    { splitMethod: "shares", customSplits: { a: 1e300, b: 1, c: 1 } },
  ]) {
    assert.ok(!expenseSchema.safeParse(expense(over)).success, JSON.stringify(over));
  }
});

test("yen splits stay whole", () => {
  assert.deepEqual(distributeEvenly(100, ["a", "b", "c"], 0), { a: 34, b: 33, c: 33 });
  const splits = normalizeSplitsToTotal(
    calculateSplits(100, ["a", "b", "c"], "percentage", { a: 33.34, b: 33.33, c: 33.33 }),
    100,
    0,
  );
  assert.ok(splits.every((s) => Number.isInteger(s.amount)));
  assert.equal(splits.reduce((sum, s) => sum + s.amount, 0), 100);
});

test("shares split the amount in proportion and lose nothing", () => {
  const split = (amount: number, shares: Record<string, number>, decimals = 2) =>
    normalizeSplitsToTotal(
      calculateSplits(amount, Object.keys(shares), "shares", shares),
      amount,
      decimals,
    ).map((s) => s.amount);

  assert.deepEqual(split(90, { a: 2, b: 1 }), [60, 30]);
  assert.deepEqual(split(100, { a: 1, b: 1, c: 1 }), [33.33, 33.33, 33.34]);
  assert.deepEqual(split(100, { a: 2, b: 0, c: 1 }, 0), [67, 0, 33]);
  assert.deepEqual(split(50, { a: 0, b: 0 }), []);
  const shares = { a: 2, b: 1, c: 0 };
  assert.ok(
    expenseSchema.safeParse(
      expense({ splitMethod: "shares", customSplits: shares }),
    ).success,
  );
});

test("amounts in another currency add up in the group's", () => {
  const values = {
    amount: 100,
    participantIds: ["a", "b", "c"],
    splitMethod: "equal" as const,
    customSplits: {},
  };
  for (const [exchangeRate, decimals] of [[10.8537, 2], [0.0061, 2], [163.27, 0]]) {
    const { amount, splits } = getGroupAmounts({ ...values, exchangeRate }, decimals);
    const units = splits.map((s) => Math.round(s.amount * 10 ** decimals));
    assert.equal(units.reduce((a, b) => a + b, 0), Math.round(amount * 10 ** decimals));
  }
  assert.deepEqual(
    getGroupAmounts(
      {
        ...values,
        amount: 40,
        participantIds: ["a", "b"],
        splitMethod: "exact",
        customSplits: { a: 30, b: 10 },
        exchangeRate: 10.85,
      },
      2,
    ),
    {
      amount: 434,
      splits: [
        { memberId: "a", amount: 325.5 },
        { memberId: "b", amount: 108.5 },
      ],
    },
  );
  assert.equal(getGroupAmounts(values, 2).amount, 100);
});

test("another currency needs a rate", () => {
  const isValid = (over: object) =>
    expenseSchema.safeParse(expense(over)).success;
  assert.ok(isValid({ currency: "EUR", exchangeRate: 10.85 }));
  assert.ok(isValid({ currency: null, exchangeRate: null }));
  assert.ok(!isValid({ currency: "EUR" }));
  assert.ok(!isValid({ currency: "EUR", exchangeRate: 0 }));
  assert.ok(!isValid({ currency: "XXX", exchangeRate: 2 }));
});
