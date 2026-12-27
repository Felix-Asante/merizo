import type { getRecurringExpenses } from "@/services/expenses/recurring-actions";
import { buttonVariants } from "@/ui/base/button";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { UserAvatar } from "@/ui/shared/avatar";
import { cn } from "@/ui/utils";
import { formatDate, formatDay } from "@/utils/activity-log";
import { getToday } from "@/utils/date";
import { REPEAT_TEXT } from "@/utils/expense/recurrence";
import { formatMoney } from "@/utils/money";
import { RepeatIcon } from "lucide-react";
import Link from "next/link";
import { StopRecurringButton } from "./stop-recurring-button";

const MAX_AVATARS = 4;
const ADD_LINK = "/expenses?repeat=monthly";

interface RecurringListProps {
  groupId: string;
  data: Awaited<ReturnType<typeof getRecurringExpenses>>;
}

export function RecurringList({ groupId, data }: RecurringListProps) {
  const { currency, items } = data;

  return (
    <div className="max-w-3xl mx-auto">
      <PageNavbar title="Recurring" hasBack="phone">
        {items.length > 0 && (
          <Link href={ADD_LINK} className={buttonVariants({ size: "sm" })}>
            Add
          </Link>
        )}
      </PageNavbar>

      {items.length === 0 ? (
        <section className="rounded-2xl bg-night px-6 py-12 text-center">
          <RepeatIcon className="size-8 mx-auto text-primary" />
          <h2 className="mt-4 text-2xl font-semibold text-balance">
            Stop typing the same expense
          </h2>
          <p className="mt-2 mb-6 max-w-sm mx-auto text-foreground/75 text-pretty">
            Rent, internet, a shared subscription. Add it once and Merizo adds
            it again every week, month or year.
          </p>
          <Link href={ADD_LINK} className={buttonVariants()}>
            Add a recurring expense
          </Link>
        </section>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <li key={item.id} className="rounded-2xl bg-card p-5">
              <div className="flex items-center gap-4">
                <CalendarPage date={item.nextDate} isPaused={item.isPaused} />
                <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-x-4 gap-y-2">
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-semibold break-words">
                      {item.title}
                    </h2>
                    <p className="text-sm text-muted-foreground text-pretty">
                      {item.isPaidByMe ? "You pay" : `${item.payer} pays`}{" "}
                      {REPEAT_TEXT[item.frequency]}
                    </p>
                  </div>
                  <div className="sm:text-right tabular-nums">
                    <p className="text-lg sm:text-xl font-semibold whitespace-nowrap">
                      {formatMoney(item.amount, currency)}
                    </p>
                    {item.myShare > 0 && item.people.length > 1 && (
                      <p className="text-sm text-muted-foreground">
                        Your share{" "}
                        <span className="whitespace-nowrap">
                          {formatMoney(item.myShare, currency)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {item.isPaused ? (
                <p className="mt-4 text-sm text-negative text-pretty">
                  Paused, because someone in it has left the group.
                  {item.canManage &&
                    " Edit it to choose the right people and start it again."}
                </p>
              ) : (
                item.nextDate <= getToday() && (
                  <p className="mt-4 text-sm text-muted-foreground text-pretty">
                    That month is closed, so this will be added when the next
                    month starts.
                  </p>
                )
              )}

              <div className="mt-5 pt-4 border-t flex items-center gap-3 min-h-13">
                <div className="flex gap-1">
                  {item.people.slice(0, MAX_AVATARS).map((name, i) => (
                    <UserAvatar key={i} name={name} size="sm" />
                  ))}
                </div>
                <p className="flex-1 min-w-0 text-sm text-muted-foreground text-pretty">
                  {item.people.length === 1
                    ? `For ${item.people[0]}`
                    : `Split between ${item.people.length}`}
                  {!item.canManage && `, added by ${item.addedBy}`}
                </p>
                {item.canManage && (
                  <div className="flex">
                    <StopRecurringButton
                      groupId={groupId}
                      recurringId={item.id}
                      title={item.title}
                    />
                    <Link
                      href={`/recurring/${item.id}/edit`}
                      aria-label={`Edit ${item.title}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      Edit
                    </Link>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The next date as a page from a tear-off calendar, and how far away it is. */
function CalendarPage({ date, isPaused }: { date: string; isPaused: boolean }) {
  const days = Math.round((Date.parse(date) - Date.parse(getToday())) / 864e5);
  const [month, day] = formatDay(date).split(" ");

  return (
    <div className="w-18 shrink-0">
      <div
        aria-hidden
        className={cn(
          "w-14 overflow-hidden rounded-[10px] bg-paper text-ink text-center",
          isPaused && "opacity-50",
        )}
      >
        <p className="bg-lime-500 text-xs font-semibold leading-5">{month}</p>
        <p className="font-display text-2xl font-semibold leading-9">{day}</p>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        <span className="sr-only">Next on {formatDate(date)}, </span>
        {isPaused
          ? "Paused"
          : days > 0
            ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
                days,
                "day",
              )
            : "Waiting"}
      </p>
    </div>
  );
}
