import type { ExpenseDetails } from "@/types/expenses";
import { buttonVariants } from "@/ui/base/button";
import { ActivityLogList } from "@/ui/shared/activity-log-list";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { Receipt } from "@/ui/shared/receipt";
import { cn } from "@/ui/utils";
import { formatDate } from "@/utils/activity-log";
import { REPEAT_TEXT } from "@/utils/expense/recurrence";
import { describeOriginal, formatMoney } from "@/utils/money";
import { LockIcon, PencilIcon, RepeatIcon } from "lucide-react";
import Link from "next/link";
import { DeleteExpenseButton } from "./delete-expense-button";

export function ExpenseDetailsPage({
  expense,
  groupId,
}: {
  expense: ExpenseDetails;
  groupId: string;
}) {
  const { amount, currentMemberId, paidById, splits } = expense;
  const getName = (id: string) =>
    expense.members.find((m) => m.id === id)?.name ?? "Unknown";
  const money = (value: number) => formatMoney(value, expense.currency);
  const isPayer = paidById === currentMemberId;

  return (
    <div className="max-w-3xl xl:max-w-5xl mx-auto">
      <PageNavbar title="Expense" hasBack>
        {expense.canManage && !expense.isClosed && (
          <>
            <Link
              href={`/expenses/${expense.id}/edit`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <PencilIcon className="size-4" />
              Edit
            </Link>
            <DeleteExpenseButton
              groupId={groupId}
              expenseId={expense.id}
              title={expense.title}
              isRepeating={!!expense.repeats}
            />
          </>
        )}
      </PageNavbar>

      <div className="grid grid-cols-1 gap-6 items-start md:grid-cols-2 xl:gap-8">
        <Receipt
          title={expense.title}
          date={expense.date}
          category={expense.category}
          total={money(amount)}
          original={
            expense.original
              ? describeOriginal(expense.original, expense.currency)
              : undefined
          }
          paidBy={`Paid by ${isPayer ? "you" : getName(paidById)}`}
          lines={splits.map((s) => ({
            id: s.memberId,
            label: s.memberId === currentMemberId ? "You" : getName(s.memberId),
            name: getName(s.memberId),
            amount: money(s.amount),
            share: s.amount,
          }))}
          note={expense.note}
        />

        <div className="space-y-6">
          <MyPart
            amount={amount}
            share={
              splits.find((s) => s.memberId === currentMemberId)?.amount ?? 0
            }
            payer={isPayer ? null : getName(paidById)}
            money={money}
          />

          {expense.history.length > 0 && (
            <section className="rounded-2xl bg-card px-6 pt-6 pb-3">
              <h2 className="text-lg font-medium mb-1">History</h2>
              <ActivityLogList
                entries={expense.history}
                members={expense.members}
                currency={expense.currency}
              />
            </section>
          )}

          {expense.repeats && (
            <p className="flex gap-3 px-6 text-sm text-muted-foreground">
              <RepeatIcon className="size-4 mt-0.5 shrink-0" />
              <span>
                Repeats {REPEAT_TEXT[expense.repeats.frequency]}.{" "}
                {expense.repeats.isPaused
                  ? "Paused right now."
                  : `Next on ${formatDate(expense.repeats.nextDate)}.`}{" "}
                <Link
                  href="/recurring"
                  className="text-foreground underline underline-offset-4"
                >
                  See recurring expenses
                </Link>
              </span>
            </p>
          )}

          {expense.isClosed ? (
            <p className="flex gap-3 px-6 text-sm text-muted-foreground">
              <LockIcon className="size-4 mt-0.5 shrink-0" />
              <span>
                This month is closed. A group admin can reopen it in{" "}
                <Link
                  href="/settle"
                  className="text-foreground underline underline-offset-4"
                >
                  Settle up
                </Link>
                .
              </span>
            </p>
          ) : (
            !expense.canManage && (
              <p className="px-6 text-sm text-muted-foreground">
                Added by {getName(expense.addedById)}. Only they can edit or
                delete it.
              </p>
            )
          )}
        </div>
      </div>
    </div>
  );
}

/** What the expense means for the current member. */
function MyPart({
  amount,
  share,
  payer,
  money,
}: {
  amount: number;
  share: number;
  /** Null when the current member paid. */
  payer: string | null;
  money: (value: number) => string;
}) {
  const lent = payer === null ? amount - share : 0;
  const [label, value, detail] =
    payer !== null
      ? share > 0
        ? ["Your share", share, `${payer} paid it for you`]
        : ["You're not part of this", null, "It doesn't change your balance"]
      : share === 0
        ? ["You lent", lent, "You paid, but none of it was for you"]
        : lent > 0
          ? ["You lent", lent, `You paid ${money(amount)}, and ${money(share)} was yours`]
          : ["You paid", amount, "It was all yours, so nobody owes you"];

  return (
    <section className="rounded-2xl bg-night p-6">
      <p className={value === null ? "text-2xl font-semibold" : "text-foreground/80"}>
        {label}
      </p>
      {value !== null && (
        <p
          className={cn(
            "mt-1 text-4xl font-semibold tracking-tight tabular-nums break-words",
            payer !== null && "text-negative",
            lent > 0 && "text-positive",
          )}
        >
          {money(value)}
        </p>
      )}
      <p className="mt-2 text-foreground/80 text-pretty break-words">{detail}</p>
    </section>
  );
}
