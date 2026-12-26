"use client";

import {
  getSettlementProgress,
  getSettlementStatus,
  type UserBalance,
} from "@/lib/settlement-engine";
import type { PeriodBalance } from "@/types/settlement";
import { BalanceHeading } from "@/ui/shared/balance-heading";
import { cn } from "@/ui/utils";

const STATUS = {
  open: { label: "Open", className: "bg-amber-500/10 text-amber-400" },
  partially_settled: {
    label: "Partly settled",
    className: "bg-blue-500/10 text-blue-400",
  },
  settled: {
    label: "Settled",
    className: "bg-emerald-500/10 text-emerald-400",
  },
};

interface SettlementOverviewCardProps {
  balance: UserBalance;
  /** Only the balances of the selected months. */
  balances: PeriodBalance[];
  periodLabel: string;
}

export function SettlementOverviewCard({
  balance,
  balances,
  periodLabel,
}: SettlementOverviewCardProps) {
  const progress = getSettlementProgress(balances);
  const status = STATUS[getSettlementStatus(balances)];

  return (
    <section className="rounded-2xl p-5 bg-card border border-border/50 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">{periodLabel}</h2>
        <span
          className={cn(
            "text-xs font-medium px-2.5 py-1 rounded-full",
            status.className,
          )}
        >
          {status.label}
        </span>
      </div>

      <BalanceHeading balance={balance} />

      {progress > 0 && progress < 100 && (
        <div>
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span>Settled by the whole group</span>
            <span className="tabular-nums">{progress}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-400"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
