import type { SplitMethod, SplitResult, SplitPreviewItem } from "@/types";
import type { GroupMember } from "@/types/groups";

export function normalizeSplitsToTotal(
  splits: SplitResult[],
  totalAmount: number,
): SplitResult[] {
  if (splits.length === 0) return [];
  const rounded = splits.map((s) => ({
    memberId: s.memberId,
    amount: Math.round(s.amount * 100) / 100,
  }));
  const sum = rounded.reduce((acc, s) => acc + s.amount, 0);
  const diff = Math.round((totalAmount - sum) * 100) / 100;
  if (Math.abs(diff) < 0.01) return rounded;
  const idx = rounded.reduce<number>((best, s, i) =>
    s.amount >= (rounded[best]?.amount ?? 0) ? i : best,
  0);
  rounded[idx] = {
    ...rounded[idx],
    amount: Math.round((rounded[idx].amount + diff) * 100) / 100,
  };
  return rounded;
}

/** Splits a total into 2-decimal parts that add up to it exactly. */
export function distributeEvenly(
  total: number,
  ids: string[],
): Record<string, number> {
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / ids.length);
  const remainder = cents - base * ids.length;
  return Object.fromEntries(
    ids.map((id, i) => [id, (base + (i < remainder ? 1 : 0)) / 100]),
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
  }
}

export function calculatePreview(
  totalAmount: number,
  paidById: string,
  participantIds: string[],
  splitMethod: SplitMethod,
  customSplits: Record<string, number>,
  members: GroupMember[],
  currentUserId: string,
): SplitPreviewItem[] {
  const splits = calculateSplits(
    totalAmount,
    participantIds,
    splitMethod,
    customSplits,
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
