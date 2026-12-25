import type { PeriodBalance, SettlementPeriod } from "@/types/settlement";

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

function getPeriodTotals(balances: PeriodBalance[], periodId: string) {
  let original = 0;
  let outstanding = 0;
  for (const b of balances) {
    if (b.periodId !== periodId) continue;
    original += Math.max(0, toCents(b.expenses));
    outstanding += Math.max(0, netCents(b));
  }
  return { original, outstanding };
}

export function getPeriodSettlementStatus(
  balances: PeriodBalance[],
  periodId: string,
): PeriodSettlementStatus {
  const { original, outstanding } = getPeriodTotals(balances, periodId);
  if (outstanding === 0) return "settled";
  return outstanding < original ? "partially_settled" : "open";
}

export function getSettlementProgress(
  balances: PeriodBalance[],
  periodId: string,
): number {
  const { original, outstanding } = getPeriodTotals(balances, periodId);
  if (outstanding === 0) return 100;
  if (original === 0) return 0;
  return Math.max(0, Math.floor((1 - outstanding / original) * 100));
}
