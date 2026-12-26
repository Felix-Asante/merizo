"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { ExpenseMember } from "@/types/expenses";
import { Receipt } from "@/ui/shared/receipt";
import {
  calculateSplits,
  normalizeSplitsToTotal,
} from "@/utils/expense/split-calculator";
import type { ExpenseFormValues } from "@/validation/expense-validation";
import { useFormContext } from "react-hook-form";

interface ExpenseReceiptProps {
  members: ExpenseMember[];
  currentMemberId: string;
}

/** The expense as it will be saved, filling in while you type. */
export function ExpenseReceipt({
  members,
  currentMemberId,
}: ExpenseReceiptProps) {
  const { watch } = useFormContext<ExpenseFormValues>();
  const { format, decimals } = useCurrency();
  const [title, amount, date, note, paidById, participantIds, method, custom, category] =
    watch([
      "title",
      "amount",
      "date",
      "note",
      "paidById",
      "participantIds",
      "splitMethod",
      "customSplits",
      "category",
    ]);

  const getName = (id: string) =>
    members.find((m) => m.id === id)?.name ?? "Unknown";
  const splits = calculateSplits(amount, participantIds, method, custom);
  // Exact amounts show as typed, so a split that doesn't add up stays visible
  const shares =
    method === "exact"
      ? splits
      : normalizeSplitsToTotal(splits, amount, decimals);

  return (
    <Receipt
      title={title.trim() || "New expense"}
      date={date}
      category={category}
      total={format(amount)}
      paidBy={`Paid by ${paidById === currentMemberId ? "you" : getName(paidById)}`}
      lines={(amount > 0
        ? shares
        : participantIds.map((memberId) => ({ memberId, amount: 0 }))
      ).map((s) => ({
        id: s.memberId,
        label: s.memberId === currentMemberId ? "You" : getName(s.memberId),
        name: getName(s.memberId),
        share: s.amount,
        amount: format(s.amount),
      }))}
      note={note}
    />
  );
}
