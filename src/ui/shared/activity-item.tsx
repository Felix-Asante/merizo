"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { ActivityItem as ActivityItemData } from "@/types/expenses";
import { UserAvatar } from "@/ui/shared/avatar";
import { cn } from "@/ui/utils";
import { formatDay } from "@/utils/activity-log";
import { HandCoinsIcon } from "lucide-react";
import Link from "next/link";

interface ActivityItemProps {
  item: ActivityItemData;
  currentMemberId: string;
}

export function ActivityItem({ item, currentMemberId }: ActivityItemProps) {
  const { format } = useCurrency();
  const { from, to, amount, myShare } = item;
  const isPayer = from.id === currentMemberId;
  const row = "flex items-center gap-3 px-4 py-3";

  if (item.kind === "settlement") {
    const receiver = to?.id === currentMemberId ? "you" : to?.name;
    return (
      <div className={row}>
        <div className="size-8 rounded-full bg-muted flex items-center justify-center shrink-0">
          <HandCoinsIcon className="size-4 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">
            {isPayer ? "You" : from.name} paid {receiver}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {formatDay(item.date)}
            {item.title && ` · ${item.title}`}
          </p>
        </div>
        <p className="text-sm font-semibold tabular-nums shrink-0">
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
      className={cn(row, "hover:bg-accent/50 transition-colors")}
    >
      <UserAvatar name={from.name} size="sm" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{item.title}</p>
        <p className="text-xs text-muted-foreground truncate">
          {formatDay(item.date)} · {isPayer ? "You" : from.name} paid{" "}
          {format(amount)}
        </p>
      </div>
      <div className="text-right shrink-0">
        {lent > 0 || owed > 0 ? (
          <>
            <p className="text-xs text-muted-foreground">
              {lent > 0 ? "You lent" : "Your share"}
            </p>
            <p
              className={cn(
                "text-sm font-semibold tabular-nums",
                lent > 0 ? "text-emerald-400" : "text-red-400",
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
