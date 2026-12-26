"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { ExpenseMember } from "@/types/expenses";
import { Receipt } from "@/ui/shared/receipt";
import {
  calculateSplits,
  getGroupAmounts,
} from "@/utils/expense/split-calculator";
import { describeOriginal } from "@/utils/money";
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
  const [title, amount, date, note, paidById, participantIds, method, custom, category, currency, exchangeRate] =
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
      "currency",
      "exchangeRate",
    ]);
  const group = useCurrency();
  // Stays in the other currency until there's a rate
  const { format, decimals } = useCurrency(exchangeRate ? null : currency);

  const getName = (id: string) =>
    members.find((m) => m.id === id)?.name ?? "someone";
  const converted = getGroupAmounts(
    {
      amount,
      participantIds,
      splitMethod: method,
      customSplits: custom,
      exchangeRate,
    },
    decimals,
  );
  // Exact amounts show as typed, so a split that doesn't add up stays visible
  const shares =
    method === "exact"
      ? calculateSplits(amount, participantIds, method, custom).map((s) => ({
          ...s,
          amount: s.amount * (exchangeRate || 1),
        }))
      : converted.splits;

  return (
    <Receipt
      title={title.trim() || "New expense"}
      date={date}
      category={category}
      total={format(converted.amount)}
      original={
        currency && exchangeRate
          ? describeOriginal(
              { amount, currency, rate: exchangeRate },
              group.code,
            )
          : undefined
      }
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
