import type { ExpenseBody } from "@/types/expenses";
import type { SplitMethod, SplitResult, SplitPreviewItem } from "@/types";

/** Rounds to the currency's smallest unit, keeping the exact total. */
export function normalizeSplitsToTotal(
  splits: SplitResult[],
  totalAmount: number,
  decimals = 2,
): SplitResult[] {
  if (splits.length === 0) return [];
  const factor = 10 ** decimals;
  const units = splits.map((s) => Math.round(s.amount * factor));
  const diff =
    Math.round(totalAmount * factor) - units.reduce((sum, u) => sum + u, 0);
  units[units.lastIndexOf(Math.max(...units))] += diff;
  return splits.map((s, i) => ({
    memberId: s.memberId,
    amount: units[i] / factor,
  }));
}

/** What each person starts with after choosing a way to split. */
export function getStartingSplits(
  method: SplitMethod,
  amount: number,
  ids: string[],
  decimals: number,
): Record<string, number> {
  switch (method) {
    case "equal":
      return {};
    case "exact":
      return distributeEvenly(amount, ids, decimals);
    case "percentage":
      return distributeEvenly(100, ids);
    case "shares":
      return Object.fromEntries(ids.map((id) => [id, 1]));
  }
}

/** Splits a total into rounded parts that add up to it exactly. */
export function distributeEvenly(
  total: number,
  ids: string[],
  decimals = 2,
): Record<string, number> {
  const factor = 10 ** decimals;
  const units = Math.round(total * factor);
  const base = Math.floor(units / ids.length);
  const remainder = units - base * ids.length;
  return Object.fromEntries(
    ids.map((id, i) => [id, (base + (i < remainder ? 1 : 0)) / factor]),
  );
}

export function calculateSplits(
  totalAmount: number,
  participantIds: string[],
  splitMethod: SplitMethod,
  customSplits: Record<string, number>,
): SplitResult[] {
  if (participantIds.length === 0 || totalAmount <= 0) return [];

  switch (splitMethod) {
    case "equal": {
      const share = totalAmount / participantIds.length;
      return participantIds.map((id) => ({ memberId: id, amount: share }));
    }
    case "exact":
      return participantIds.map((id) => ({
        memberId: id,
        amount: customSplits[id] ?? 0,
      }));
    case "percentage":
      return participantIds.map((id) => ({
        memberId: id,
        amount: (totalAmount * (customSplits[id] ?? 0)) / 100,
      }));
    case "shares": {
      const count = getSplitTotal(participantIds, customSplits);
      if (count === 0) return [];
      return participantIds.map((id) => ({
        memberId: id,
        amount: (totalAmount * (customSplits[id] ?? 0)) / count,
      }));
    }
  }
}

/**
 * The total and everyone's part in the group's currency. Without a rate, the
 * amounts already are.
 */
export function getGroupAmounts(
  values: Pick<
    ExpenseBody,
    "amount" | "participantIds" | "splitMethod" | "customSplits" | "exchangeRate"
  >,
  decimals: number,
): { amount: number; splits: SplitResult[] } {
  const { participantIds, splitMethod, customSplits } = values;
  const rate = values.exchangeRate ?? 1;
  const factor = 10 ** decimals;
  const amount = values.exchangeRate
    ? Math.round(values.amount * rate * factor) / factor
    : values.amount;
  const splits = calculateSplits(
    values.amount,
    participantIds,
    splitMethod,
    customSplits,
  ).map((s) => ({ ...s, amount: s.amount * rate }));
  return { amount, splits: normalizeSplitsToTotal(splits, amount, decimals) };
}

export function calculatePreview(
  totalAmount: number,
  paidById: string,
  participantIds: string[],
  splitMethod: SplitMethod,
  customSplits: Record<string, number>,
  members: { id: string; name: string }[],
  currentUserId: string,
  decimals = 2,
): SplitPreviewItem[] {
  const splits = normalizeSplitsToTotal(
    calculateSplits(totalAmount, participantIds, splitMethod, customSplits),
    totalAmount,
    decimals,
  );
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const payerIsCurrentUser = paidById === currentUserId;

  return splits
    .filter((s) => s.memberId !== paidById && s.amount > 0)
    .map((s) => {
      const member = memberMap.get(s.memberId);
      const isCurrentUser = s.memberId === currentUserId;

      return {
        memberId: s.memberId,
        name: isCurrentUser ? "You" : (member?.name ?? "Unknown"),
        share: s.amount,
        relation: payerIsCurrentUser
          ? ("owes_you" as const)
          : ("you_owe" as const),
      };
    });
}

export function getSplitTotal(
  participantIds: string[],
  customSplits: Record<string, number>,
): number {
  return participantIds.reduce((acc, id) => acc + (customSplits[id] ?? 0), 0);
}
