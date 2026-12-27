import type { SplitResult } from "@/types";
import type { ExpenseChange } from "@/types/activity-log";

type ComparableExpense = {
  title: string;
  amount: number;
  date: string;
  note: string | null;
  category: string | null;
  paidById: string;
  splits: SplitResult[];
};

const splitKey = (splits: SplitResult[]) =>
  splits
    .map((s) => `${s.memberId}:${s.amount.toFixed(2)}`)
    .sort()
    .join();

export function diffExpense(
  before: ComparableExpense,
  after: ComparableExpense,
): ExpenseChange[] {
  const changes: ExpenseChange[] = [];
  const compare = (
    field: ExpenseChange["field"],
    from: string | number | null,
    to: string | number | null,
  ) => {
    if ((from || null) !== (to || null)) changes.push({ field, from, to });
  };

  compare("title", before.title, after.title);
  compare("amount", before.amount, after.amount);
  compare("date", before.date, after.date);
  compare("note", before.note, after.note);
  compare("category", before.category, after.category);
  compare("paidBy", before.paidById, after.paidById);
  if (splitKey(before.splits) !== splitKey(after.splits)) {
    changes.push({ field: "split" });
  }
  return changes;
}
