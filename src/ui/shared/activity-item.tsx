"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { ActivityItem as ActivityItemData } from "@/types/expenses";
import { UserAvatar } from "@/ui/shared/avatar";
import { cn } from "@/ui/utils";
import { formatDay } from "@/utils/activity-log";
import { HandCoinsIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

interface ActivityItemProps {
  item: ActivityItemData;
  currentMemberId: string;
}

export function ActivityItem({ item, currentMemberId }: ActivityItemProps) {
  const { format } = useCurrency();
  const { from, to, amount, myShare } = item;
  const isPayer = from.id === currentMemberId;
  const payer = isPayer ? "You" : from.name;
  const day = formatDay(item.date);

  if (item.kind === "settlement") {
    const receiver = to?.id === currentMemberId ? "you" : to?.name;
    return (
      <div className={ROW}>
        <div className="size-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
          <HandCoinsIcon className="size-4 text-muted-foreground" />
        </div>
        <Main
          title={`${payer} paid ${receiver}`}
          day={day}
          detail={item.title || "Payment"}
        />
        <p className="text-sm font-semibold tabular-nums text-right shrink-0">
          {format(amount)}
        </p>
      </div>
    );
  }

  const lent = isPayer ? amount - myShare : 0;
  const owed = isPayer ? 0 : myShare;

  return (
    <Link
      href={`/expenses/${item.id}`}
      className={cn(ROW, "hover:bg-accent transition-colors")}
    >
      <UserAvatar name={from.name} size="sm" />
      <Main
        title={item.title}
        day={day}
        detail={
          <>
            {payer} paid
            <span className="hidden sm:inline"> {format(amount)}</span>
          </>
        }
      />
      <div className="text-right shrink-0">
        {lent > 0 || owed > 0 ? (
          <>
            <p className="text-xs text-muted-foreground">
              {lent > 0 ? "You lent" : "Your share"}
            </p>
            <p
              className={cn(
                "text-sm font-semibold tabular-nums",
                lent > 0 ? "text-positive" : "text-negative",
              )}
            >
              {format(lent || owed)}
            </p>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            {isPayer ? "Only you" : "Not involved"}
          </p>
        )}
      </div>
    </Link>
  );
}

const ROW = "flex items-center gap-4 px-5 py-4";

function Main({
  title,
  day,
  detail,
}: {
  title: ReactNode;
  day: string;
  detail: ReactNode;
}) {
  return (
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium truncate">{title}</p>
      <p className="text-xs text-muted-foreground truncate">
        {day} · {detail}
      </p>
    </div>
  );
}
