import type { UserBalance } from "@/lib/settlement-engine";
import { formatMoney } from "./money";

/** Monday at midnight, UTC. */
export function getWeekStart(now: Date) {
  const daysSinceMonday = (now.getUTCDay() + 6) % 7;
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - daysSinceMonday,
    ),
  );
}

/** One group's part of the weekly email. Null when there's nothing to say. */
export function describeWeek(
  { youOwe, youAreOwed }: UserBalance,
  newExpenses: number,
  toConfirm: number,
  currency: string,
) {
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const lines = [
    youOwe > 0 && `You owe ${formatMoney(youOwe, currency)}.`,
    youAreOwed > 0 && `You're owed ${formatMoney(youAreOwed, currency)}.`,
    toConfirm > 0 && `${count(toConfirm, "payment")} to confirm.`,
    newExpenses > 0 && `${count(newExpenses, "new expense")}.`,
  ].filter(Boolean);
  return lines.length > 0 ? lines.join(" ") : null;
}
