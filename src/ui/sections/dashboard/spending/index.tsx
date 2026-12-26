import { getCategoryIcon } from "@/config/category-icons";
import { getCategoryLabel } from "@/config/constants";
import type { getSpending } from "@/services/expenses/spending-actions";
import { buttonVariants } from "@/ui/base/button";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { cn } from "@/ui/utils";
import { formatMonth } from "@/utils/activity-log";
import { addMonths } from "@/utils/expense/spending";
import { formatMoney } from "@/utils/money";
import Link from "next/link";
import { createElement } from "react";

const monthLink = (month: string) => `/spending?month=${month}`;

export function Spending({
  data,
}: {
  data: Awaited<ReturnType<typeof getSpending>>;
}) {
  const { categories, currency, earlier, later, mine, month, total } = data;
  const money = (amount: number) => formatMoney(amount, currency);

  return (
    <div className="max-w-3xl mx-auto">
      <PageNavbar title="Spending" hasBack="phone" />

      <div className="space-y-6">
        <section className="rounded-2xl bg-night p-5 sm:p-8">
          <h2 className="text-lg sm:text-xl font-medium">
            {formatMonth(month)}
          </h2>
          <p className="mt-2 text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums break-words">
            {money(total)}
          </p>
          <p className="mt-2 text-foreground/80 text-pretty">
            {total > 0
              ? `Your share is ${money(mine)}`
              : "Nothing spent this month"}
            {data.previousTotal > 0 &&
              `. ${formatMonth(addMonths(month, -1)).split(" ")[0]} was ${money(data.previousTotal)}`}
          </p>

          {data.months.some((m) => m.total > 0) && (
            <MonthBars months={data.months} selected={month} money={money} />
          )}

          {(earlier || later) && (
            <div className="mt-4 flex justify-between text-sm font-medium [&>a]:underline-offset-4 [&>a:hover]:underline">
              {earlier && (
                <Link href={monthLink(earlier)} replace>
                  Earlier months
                </Link>
              )}
              {later && (
                <Link href={monthLink(later)} replace className="ml-auto">
                  Latest months
                </Link>
              )}
            </div>
          )}
        </section>

        {categories.length > 0 ? (
          <section className="rounded-2xl bg-card p-5 sm:p-8">
            <h2 className="text-lg font-medium mb-5">Where it went</h2>
            <ul className="space-y-6">
              {categories.map((c) => (
                <li key={c.category} className="flex items-center gap-4">
                  <span className="flex items-center justify-center size-10 shrink-0 rounded-[10px] bg-muted">
                    {createElement(getCategoryIcon(c.category), {
                      className: "size-5 text-muted-foreground",
                    })}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="font-medium">
                        {getCategoryLabel(c.category)}
                      </p>
                      <p className="tabular-nums">
                        <span className="font-semibold">{money(c.total)}</span>
                        <span className="inline-block w-12 text-right text-sm text-muted-foreground">
                          {c.percent < 1 ? "<1" : c.percent}%
                        </span>
                      </p>
                    </div>
                    <div
                      aria-hidden
                      className="mt-2 h-2 rounded-full bg-muted overflow-hidden"
                    >
                      <div
                        className="h-full min-w-1 rounded-full bg-primary"
                        style={{ width: `${(c.total / total) * 100}%` }}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="rounded-2xl bg-card p-8 text-center">
            <p className="mb-4 text-muted-foreground">
              Expenses dated in {formatMonth(month)} will appear here.
            </p>
            <Link
              href="/expenses"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Add expense
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}

/** The months as bars, which also switch the month. */
function MonthBars({
  months,
  selected,
  money,
}: {
  months: { month: string; total: number }[];
  selected: string;
  money: (amount: number) => string;
}) {
  const highest = Math.max(...months.map((m) => m.total), 1);
  const compact = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  });

  return (
    <nav aria-label="Months" className="mt-8 grid grid-cols-6 gap-1 sm:gap-3">
      {months.map(({ month, total }) => {
        const isSelected = month === selected;
        return (
          <Link
            key={month}
            href={monthLink(month)}
            // Going back leaves the page instead of stepping through months
            replace
            scroll={false}
            aria-current={isSelected ? "page" : undefined}
            aria-label={`${formatMonth(month)}, ${money(total)}`}
            className="group flex flex-col items-center gap-2 rounded-[10px] py-2 text-sm tabular-nums hover:bg-foreground/5 transition-colors"
          >
            <span className="h-36 w-full flex flex-col items-center justify-end gap-1.5">
              <span className="text-xs sm:text-sm text-foreground/80">
                {total > 0 ? compact.format(total) : ""}
              </span>
              <span
                className={cn(
                  "w-7 sm:w-12 min-h-1 rounded-t-md transition-colors",
                  isSelected
                    ? "bg-primary"
                    : "bg-foreground/25 group-hover:bg-foreground/40",
                )}
                style={{ height: `${(total / highest) * 80}%` }}
              />
            </span>
            <span
              className={cn(isSelected ? "font-semibold" : "text-foreground/80")}
            >
              {formatMonth(month).slice(0, 3)}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
