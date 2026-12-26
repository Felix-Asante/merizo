"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { UserBalance } from "@/lib/settlement-engine";
import { buttonVariants } from "@/ui/base/button";
import { cn } from "@/ui/utils";
import Link from "next/link";
import type { CSSProperties } from "react";
import { AvatarGroup } from "./avatar";
import { BillIllustration } from "./bill-illustration";

interface BalanceCardProps {
  balance: UserBalance;
  /** Who the current member still has to pay, or be paid by. */
  debts: { from: string; to: string }[];
  members: { id: string; name: string }[];
  currentMemberId: string;
  /** Names of the people in the group. */
  people: string[];
  /** The months the balance is for. */
  period?: string;
  /** How much of the group's debts is paid, in percent. */
  progress?: number;
  /** On Home: shows who it's with, and a button to Settle up. */
  isSummary?: boolean;
}

/** "Ana", "Ana and Bob" or "3 people" */
function listPeople(names: string[]) {
  return names.length > 2 ? `${names.length} people` : names.join(" and ");
}

/** What the current member owes or is owed, next to the group's bill. */
export function BalanceCard({
  balance,
  debts,
  members,
  currentMemberId,
  people,
  period,
  progress = 0,
  isSummary = false,
}: BalanceCardProps) {
  const { format } = useCurrency();
  const { net, youOwe, youAreOwed } = balance;

  const others = debts.map((debt) => {
    const id = debt.from === currentMemberId ? debt.to : debt.from;
    return members.find((m) => m.id === id)?.name ?? "someone";
  });
  const isSettled = youOwe === 0 && youAreOwed === 0;
  const isBoth = youOwe > 0 && youAreOwed > 0;
  const amount = isSettled ? "You're settled" : format(Math.abs(net));
  const heading = net < 0 ? "you owe" : "you're owed";
  const detail = isSettled
    ? "Other people in the group still owe each other."
    : isBoth
      ? `You owe ${format(youOwe)} and are owed ${format(youAreOwed)}`
      : `${youOwe > 0 ? "to" : "by"} ${listPeople(others)}`;

  return (
    <section
      className={cn(
        "relative sm:min-h-52 flex sm:items-center rounded-2xl bg-night overflow-hidden p-5 sm:px-8 sm:py-7",
        period ? "min-h-68" : "min-h-56",
      )}
    >
      <div className="@container relative z-10 w-full">
        {period && (
          <h2 className="mb-3 sm:mb-4 text-lg sm:text-xl font-medium">
            {period}
          </h2>
        )}
        {!isSettled && (
          <p className="sm:text-lg text-foreground/80">
            {net === 0
              ? "You're even overall"
              : isBoth
                ? `Overall, ${heading}`
                : heading.replace("y", "Y")}
          </p>
        )}
        <p
          // Shrinks long amounts so they stay on one line and clear of the bill
          style={{ "--length": amount.length } as CSSProperties}
          className={cn(
            "font-semibold leading-tight tracking-tight tabular-nums whitespace-nowrap text-[min(2.75rem,calc(150cqw/var(--length)))] sm:text-[min(3.75rem,calc(105cqw/var(--length)))]",
            net < 0 && "text-negative",
            net > 0 && "text-positive",
          )}
        >
          {amount}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 max-w-[55%]">
          {/* Both ways, avatars wouldn't say who owes whom */}
          {isSummary && !isSettled && !isBoth && (
            <AvatarGroup names={others} className="ring-night" />
          )}
          <p className="min-w-0 sm:text-lg text-foreground/80 text-pretty break-words">
            {detail}
          </p>
        </div>
        {isSummary && !isSettled && (
          <Link
            href="/settle"
            className={buttonVariants({
              variant: youOwe > 0 ? "default" : "outline",
              className: "mt-5",
            })}
          >
            Settle up
          </Link>
        )}
        {progress > 0 && (
          <div className="mt-5 max-w-[50%] sm:max-w-64">
            <div aria-hidden className="h-2 rounded-full bg-foreground/15">
              <div
                className="h-full rounded-full bg-positive"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-foreground/80 tabular-nums">
              Group has settled {progress}%
            </p>
          </div>
        )}
      </div>
      <BillIllustration
        people={people}
        className="absolute bottom-0 right-0 sm:right-6 w-36 sm:w-60"
      />
    </section>
  );
}
