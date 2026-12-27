import assert from "node:assert/strict";
import { test } from "node:test";
import type { PeriodBalance, SettlementRecord } from "@/types/settlement";
import {
  allocatePayment,
  combineSuggestions,
  computeUserBalance,
  generateSuggestions,
  getPaymentsToConfirm,
  getSettlementProgress,
  getSettlementStatus,
  isMonthOver,
} from "./settlement-engine";

const balance = (
  memberId: string,
  expenses: number,
  settled = 0,
  periodId = "p",
): PeriodBalance => ({ periodId, memberId, expenses, settled });

function settle(balances: PeriodBalance[], from: string, to: string, amount: number) {
  return balances.map((b) => {
    if (b.memberId === from) return { ...b, settled: b.settled + amount };
    if (b.memberId === to) return { ...b, settled: b.settled - amount };
    return b;
  });
}

test("a chained debt is cleared by its suggested payment", () => {
  // A owes B 10 and B owes C 10
  const balances = [balance("A", -10), balance("B", 0), balance("C", 10)];
  assert.deepEqual(generateSuggestions(balances), [
    { from: "A", to: "C", amount: 10 },
  ]);
  assert.deepEqual(generateSuggestions(settle(balances, "A", "C", 10)), []);
});

test("following every suggestion always reaches zero", () => {
  let balances = [
    balance("A", -33.33),
    balance("B", -0.01),
    balance("C", 20.1),
    balance("D", 33.34),
    balance("E", -20.1),
  ];
  for (const s of generateSuggestions(balances)) {
    balances = settle(balances, s.from, s.to, s.amount);
  }
  assert.deepEqual(generateSuggestions(balances), []);
  assert.equal(getSettlementStatus(balances), "settled");
  assert.equal(getSettlementProgress(balances), 100);
});

test("a partial payment leaves the rest", () => {
  const balances = settle([balance("A", -10), balance("B", 10)], "A", "B", 4);
  assert.deepEqual(generateSuggestions(balances), [
    { from: "A", to: "B", amount: 6 },
  ]);
  assert.equal(getSettlementStatus(balances), "partially_settled");
  assert.equal(getSettlementProgress(balances), 40);
});

test("an overpayment is owed back", () => {
  const balances = settle([balance("A", -10), balance("B", 10)], "A", "B", 15);
  assert.deepEqual(generateSuggestions(balances), [
    { from: "B", to: "A", amount: 5 },
  ]);
});

test("months are not offset against each other", () => {
  const balances = [balance("A", -10, 0, "jan"), balance("A", 25, 0, "feb")];
  assert.deepEqual(computeUserBalance(balances, "A"), {
    youOwe: 10,
    youAreOwed: 25,
    net: 15,
  });
});

test("a month is over only once the next one starts", () => {
  const now = new Date("2026-01-15T00:00:00Z");
  assert.ok(isMonthOver(2025, 11, now));
  assert.ok(!isMonthOver(2026, 0, now));
  assert.ok(!isMonthOver(2026, 1, now));
});

test("months are combined per pair and paid oldest first", () => {
  const balances = [
    balance("A", -10, 0, "feb"),
    balance("B", 10, 0, "feb"),
    balance("A", -5.5, 0, "jan"),
    balance("B", 5.5, 0, "jan"),
  ];
  const periods = [
    { id: "feb", year: 2026, month: 1, status: "open" as const },
    { id: "jan", year: 2026, month: 0, status: "open" as const },
  ];
  const [pair, ...rest] = combineSuggestions(balances, periods);
  assert.equal(rest.length, 0);
  assert.equal(pair.amount, 15.5);
  assert.deepEqual(allocatePayment(pair.parts, 15.5), [
    { periodId: "jan", amount: 5.5 },
    { periodId: "feb", amount: 10 },
  ]);
  assert.deepEqual(allocatePayment(pair.parts, 6), [
    { periodId: "jan", amount: 5.5 },
    { periodId: "feb", amount: 0.5 },
  ]);
});

test("a payment over several months is confirmed once", () => {
  const record = (
    id: string,
    amount: number,
    more: Partial<SettlementRecord> = {},
  ): SettlementRecord => ({
    id,
    settlementId: id,
    periodStatus: "open",
    fromMemberId: "a",
    toMemberId: "b",
    amount,
    periodId: "p",
    periodYear: 2026,
    periodMonth: 0,
    note: null,
    settledOn: "2026-02-01",
    isConfirmed: false,
    createdAt: "2026-02-01T10:00:00.000Z",
    ...more,
  });

  const payments = getPaymentsToConfirm(
    [
      record("1", 0.1),
      record("2", 0.2),
      record("3", 5, { createdAt: "2026-02-01T10:00:01.000Z" }),
      record("4", 5, { fromMemberId: "c" }),
      record("5", 5, { isConfirmed: true }),
      record("6", 5, { periodStatus: "finalized" }),
      record("7", 5, { toMemberId: "c" }),
    ],
    "b",
  );
  assert.deepEqual(
    payments.map((p) => [p.settlementIds, p.amount]),
    [
      [["1", "2"], 0.3],
      [["3"], 5],
      [["4"], 5],
    ],
  );
});
