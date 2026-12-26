"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { UserBalance } from "@/lib/settlement-engine";
import { cn } from "@/ui/utils";

/** Says in words whether you owe or are owed, and splits it out when it's both. */
export function BalanceHeading({ balance }: { balance: UserBalance }) {
  const { format } = useCurrency();
  const { net, youOwe, youAreOwed } = balance;

  if (youOwe === 0 && youAreOwed === 0) {
    return <p className="text-2xl font-bold">You&apos;re all settled up</p>;
  }

  return (
    <div>
      <p className="text-sm text-muted-foreground">
        {net < 0 ? "You owe" : net > 0 ? "You're owed" : "You're even overall"}
      </p>
      <p
        className={cn(
          "text-4xl font-bold tracking-tight tabular-nums",
          net < 0 && "text-red-400",
          net > 0 && "text-emerald-400",
        )}
      >
        {format(Math.abs(net))}
      </p>
      {youOwe > 0 && youAreOwed > 0 && (
        <p className="mt-2 text-sm text-muted-foreground tabular-nums">
          You owe {format(youOwe)} and are owed {format(youAreOwed)}
        </p>
      )}
    </div>
  );
}
