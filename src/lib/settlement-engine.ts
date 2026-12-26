import type {
  PaymentToConfirm,
  PeriodBalance,
  SettlementPeriod,
  SettlementRecord,
} from "@/types/settlement";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export type UserBalance = {
  youOwe: number;
  youAreOwed: number;
  net: number;
};

export type SettlementSuggestion = {
  from: string;
  to: string;
  amount: number;
};

export type PeriodSettlementStatus = "open" | "partially_settled" | "settled";

/** Used in place of a period id to mean every open month. */
export const ALL_MONTHS = "all";

export function formatPeriodLabel(year: number, month: number): string {
  return `${MONTH_NAMES[month]} ${year}`;
}

export function isMonthOver(year: number, month: number, now = new Date()) {
  return year * 12 + month < now.getUTCFullYear() * 12 + now.getUTCMonth();
}

export function getPeriodLabel(
  periodId: string,
  periods: SettlementPeriod[],
): string {
  if (periodId === ALL_MONTHS) return "All months";
  const period = periods.find((p) => p.id === periodId);
  if (!period) return "Unknown Period";
  return formatPeriodLabel(period.year, period.month);
}

// Whole cents, so sums stay exact
const toCents = (amount: number) => Math.round(amount * 100);
const netCents = (b: PeriodBalance) => toCents(b.expenses) + toCents(b.settled);

/** Each month is settled on its own, so months are not offset against each other. */
export function computeUserBalance(
  balances: PeriodBalance[],
  memberId: string,
): UserBalance {
  let owe = 0;
  let owed = 0;

  for (const b of balances) {
    if (b.memberId !== memberId) continue;
    const net = netCents(b);
    if (net < 0) owe -= net;
    else owed += net;
  }

  return {
    youOwe: owe / 100,
    youAreOwed: owed / 100,
    net: (owed - owe) / 100,
  };
}

/** Expects the balances of a single period. */
export function generateSuggestions(
  balances: PeriodBalance[],
): SettlementSuggestion[] {
  const creditors: { id: string; cents: number }[] = [];
  const debtors: { id: string; cents: number }[] = [];

  for (const b of balances) {
    const net = netCents(b);
    if (net > 0) creditors.push({ id: b.memberId, cents: net });
    else if (net < 0) debtors.push({ id: b.memberId, cents: -net });
  }

  creditors.sort((a, b) => b.cents - a.cents);
  debtors.sort((a, b) => b.cents - a.cents);

  const suggestions: SettlementSuggestion[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const cents = Math.min(debtors[i].cents, creditors[j].cents);
    suggestions.push({
      from: debtors[i].id,
      to: creditors[j].id,
      amount: cents / 100,
    });
    debtors[i].cents -= cents;
    creditors[j].cents -= cents;
    if (debtors[i].cents === 0) i++;
    if (creditors[j].cents === 0) j++;
  }

  return suggestions;
}

export type CombinedSuggestion = SettlementSuggestion & {
  /** How much belongs to each month, oldest first. */
  parts: { periodId: string; amount: number }[];
};

/** Adds up each month's suggestions per pair, so paying one clears its months. */
export function combineSuggestions(
  balances: PeriodBalance[],
  periods: SettlementPeriod[],
): CombinedSuggestion[] {
  const oldestFirst = [...periods].sort(
    (a, b) => a.year - b.year || a.month - b.month,
  );
  const pairs = new Map<string, CombinedSuggestion>();

  for (const { id: periodId } of oldestFirst) {
    const month = balances.filter((b) => b.periodId === periodId);
    for (const { from, to, amount } of generateSuggestions(month)) {
      const key = `${from}>${to}`;
      const pair = pairs.get(key) ?? { from, to, amount: 0, parts: [] };
      pair.amount = (toCents(pair.amount) + toCents(amount)) / 100;
      pair.parts.push({ periodId, amount });
      pairs.set(key, pair);
    }
  }
  return [...pairs.values()].sort((a, b) => b.amount - a.amount);
}

/** Splits a payment over the months, filling the oldest first. */
export function allocatePayment(
  parts: CombinedSuggestion["parts"],
  amount: number,
): CombinedSuggestion["parts"] {
  let left = toCents(amount);
  const result: CombinedSuggestion["parts"] = [];
  for (const part of parts) {
    const cents = Math.min(left, toCents(part.amount));
    if (cents > 0) result.push({ periodId: part.periodId, amount: cents / 100 });
    left -= cents;
  }
  return result;
}

/** Joins the months of a payment again, so the receiver answers it once. */
export function getPaymentsToConfirm(
  settlements: SettlementRecord[],
  memberId: string,
): PaymentToConfirm[] {
  const payments = new Map<string, PaymentToConfirm>();
  for (const s of settlements) {
    if (s.toMemberId !== memberId || s.isConfirmed || s.periodStatus !== "open") {
      continue;
    }
    // The months of one payment are saved with the same time
    const key = `${s.fromMemberId}>${s.createdAt}`;
    const payment = payments.get(key) ?? {
      settlementIds: [],
      fromMemberId: s.fromMemberId,
      amount: 0,
      note: s.note,
      date: s.settledOn ?? s.createdAt.slice(0, 10),
    };
    payment.settlementIds.push(s.settlementId);
    payment.amount = (toCents(payment.amount) + toCents(s.amount)) / 100;
    payments.set(key, payment);
  }
  return [...payments.values()];
}

function getTotals(balances: PeriodBalance[]) {
  let original = 0;
  let outstanding = 0;
  for (const b of balances) {
    original += Math.max(0, toCents(b.expenses));
    outstanding += Math.max(0, netCents(b));
  }
  return { original, outstanding };
}

export function getSettlementStatus(
  balances: PeriodBalance[],
): PeriodSettlementStatus {
  const { original, outstanding } = getTotals(balances);
  if (outstanding === 0) return "settled";
  return outstanding < original ? "partially_settled" : "open";
}

export function getSettlementProgress(balances: PeriodBalance[]): number {
  const { original, outstanding } = getTotals(balances);
  if (outstanding === 0) return 100;
  if (original === 0) return 0;
  return Math.max(0, Math.floor((1 - outstanding / original) * 100));
}
