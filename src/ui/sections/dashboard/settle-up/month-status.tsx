"use client";

import {
  formatPeriodLabel,
  generateSuggestions,
  isMonthOver,
} from "@/lib/settlement-engine";
import { setMonthClosed } from "@/services/expenses/settlement-actions";
import type { PeriodBalance, SettlementPeriod } from "@/types/settlement";
import { Button } from "@/ui/base/button";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import { LockIcon } from "lucide-react";
import { toast } from "sonner";

/** Offers to close a month once it's over and settled. */
export function CloseMonth({
  groupId,
  period,
  balances,
}: {
  groupId: string;
  period: SettlementPeriod | undefined;
  balances: PeriodBalance[];
}) {
  if (
    !period ||
    !isMonthOver(period.year, period.month) ||
    generateSuggestions(balances).length > 0
  ) {
    return null;
  }
  const label = formatPeriodLabel(period.year, period.month);

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" className="w-full h-11 rounded-xl">
          <LockIcon className="size-4" />
          Close {label}
        </Button>
      }
      title={`Close ${label}?`}
      description="Nobody can add, edit or delete its expenses and settlements until it's reopened."
      confirmLabel="Close month"
      onConfirm={async () => {
        const { error } = await setMonthClosed(groupId, period.id, true);
        if (!error) toast.success(`${label} closed`);
        return error;
      }}
    />
  );
}

export function ClosedMonths({
  groupId,
  periods,
  isAdmin,
}: {
  groupId: string;
  periods: SettlementPeriod[];
  isAdmin: boolean;
}) {
  if (periods.length === 0) return null;

  return (
    <section className="rounded-2xl bg-card border border-border/50 p-4">
      <h3 className="text-sm font-semibold mb-2">Closed months</h3>
      <ul className="divide-y divide-border">
        {periods.map((period) => {
          const label = formatPeriodLabel(period.year, period.month);
          return (
            <li
              key={period.id}
              className="flex items-center justify-between gap-3 py-2 text-sm"
            >
              {label}
              {isAdmin && (
                <ConfirmDialog
                  trigger={
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Reopen ${label}`}
                    >
                      Reopen
                    </Button>
                  }
                  title={`Reopen ${label}?`}
                  description="Its expenses and settlements can be changed again."
                  confirmLabel="Reopen"
                  onConfirm={async () => {
                    const { error } = await setMonthClosed(
                      groupId,
                      period.id,
                      false,
                    );
                    if (!error) toast.success(`${label} reopened`);
                    return error;
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
