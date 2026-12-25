import type { ExpenseDetails } from "@/types/expenses";
import { buttonVariants } from "@/ui/base/button";
import { ActivityLogList } from "@/ui/shared/activity-log-list";
import { UserAvatar } from "@/ui/shared/avatar";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { formatDate } from "@/utils/activity-log";
import { formatMoney } from "@/utils/money";
import { PencilIcon } from "lucide-react";
import Link from "next/link";
import { DeleteExpenseButton } from "./delete-expense-button";

const CARD = "rounded-2xl bg-card border border-border/50 p-4";

export function ExpenseDetailsPage({
  expense,
  groupId,
}: {
  expense: ExpenseDetails;
  groupId: string;
}) {
  const getName = (id: string) =>
    id === expense.currentMemberId
      ? "You"
      : (expense.members.find((m) => m.id === id)?.name ?? "Unknown");
  const money = (amount: number) => formatMoney(amount, expense.currency);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <PageNavbar title="Expense" />

      <section className={`${CARD} text-center`}>
        <h2 className="text-base font-medium break-words">{expense.title}</h2>
        <p className="text-3xl font-bold my-2">{money(expense.amount)}</p>
        <p className="text-sm text-muted-foreground">
          {expense.paidById === expense.currentMemberId
            ? "You paid"
            : `Paid by ${getName(expense.paidById)}`}{" "}
          on {formatDate(expense.date)}
        </p>
        {expense.note && (
          <p className="text-sm mt-3 break-words">{expense.note}</p>
        )}
      </section>

      <section className={CARD}>
        <h3 className="text-sm font-semibold text-muted-foreground mb-3">
          Split between
        </h3>
        <ul className="space-y-3">
          {expense.splits.map((split) => (
            <li key={split.memberId} className="flex items-center gap-3 text-sm">
              <UserAvatar
                name={
                  expense.members.find((m) => m.id === split.memberId)?.name ??
                  ""
                }
                size="sm"
              />
              <span className="flex-1 truncate">{getName(split.memberId)}</span>
              <span className="font-semibold">{money(split.amount)}</span>
            </li>
          ))}
        </ul>
      </section>

      {expense.isClosed ? (
        <p className="text-sm text-muted-foreground text-center">
          This month is closed. A group admin can reopen it in{" "}
          <Link href="/settle" className="text-primary hover:underline">
            Settle Up
          </Link>
          .
        </p>
      ) : !expense.canManage ? (
        <p className="text-sm text-muted-foreground text-center">
          Added by {getName(expense.addedById)}. Only they can edit or delete it.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Link
            href={`/expenses/${expense.id}/edit`}
            className={buttonVariants({
              variant: "outline",
              className: "h-11 rounded-xl",
            })}
          >
            <PencilIcon className="size-4" />
            Edit
          </Link>
          <DeleteExpenseButton
            groupId={groupId}
            expenseId={expense.id}
            title={expense.title}
          />
        </div>
      )}

      {expense.history.length > 0 && (
        <section className={CARD}>
          <h3 className="text-sm font-semibold text-muted-foreground">
            History
          </h3>
          <ActivityLogList
            entries={expense.history}
            members={expense.members}
            currency={expense.currency}
          />
        </section>
      )}
    </div>
  );
}
