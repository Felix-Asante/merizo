"use client";

import { useCurrency } from "@/hooks/use-currency";
import { useSettle } from "@/hooks/use-settle";
import { ALL_MONTHS, type CombinedSuggestion } from "@/lib/settlement-engine";
import type { DashboardData } from "@/types";
import { Button } from "@/ui/base/button";
import { RemindButton } from "@/ui/shared/remind-button";
import { UserAvatar } from "@/ui/shared/avatar";
import { cn } from "@/ui/utils";
import { getToday } from "@/utils/date";
import { useState } from "react";
import { SettleModal } from "../settle-up/settle-modal";

/** Who the current member has to pay, and who has to pay them. */
export function DebtList({ data }: { data: DashboardData }) {
  const { debts, members, currentMemberId, groupId } = data;
  const { format } = useCurrency();
  const settle = useSettle(groupId);
  const [selected, setSelected] = useState<CombinedSuggestion | null>(null);

  if (debts.length === 0) return null;

  return (
    <section className="rounded-2xl bg-card px-4 divide-y">
      {debts.map((debt) => {
        const isOwing = debt.from === currentMemberId;
        const otherId = isOwing ? debt.to : debt.from;
        const name = members.find((m) => m.id === otherId)?.name ?? "Unknown";
        return (
          <div
            key={`${debt.from}-${debt.to}`}
            className="flex items-center gap-3 py-3"
          >
            <UserAvatar name={name} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {isOwing ? `You owe ${name}` : `${name} owes you`}
              </p>
              <div className="flex flex-wrap items-center gap-x-3">
                <p
                  className={cn(
                    "text-sm font-semibold tabular-nums",
                    isOwing ? "text-negative" : "text-positive",
                  )}
                >
                  {format(debt.amount)}
                </p>
                {!isOwing && (
                  <RemindButton
                    groupId={groupId}
                    debtor={members.find((m) => m.id === otherId)}
                    amount={debt.amount}
                  />
                )}
              </div>
            </div>
            <Button
              size="sm"
              variant={isOwing ? "default" : "outline"}
              className="rounded-[10px]"
              aria-label={`Settle with ${name}`}
              onClick={() => setSelected(debt)}
            >
              Settle
            </Button>
          </div>
        );
      })}

      <SettleModal
        open={selected !== null}
        onClose={() => setSelected(null)}
        suggestion={selected}
        members={members}
        onConfirm={(suggestion, amount, note) =>
          settle({
            periodId: ALL_MONTHS,
            fromId: suggestion.from,
            toId: suggestion.to,
            amount,
            note,
            date: getToday(),
          })
        }
      />
    </section>
  );
}
