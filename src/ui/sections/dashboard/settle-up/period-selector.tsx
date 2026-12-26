"use client";

import {
  ALL_MONTHS,
  formatPeriodLabel,
  getSettlementStatus,
} from "@/lib/settlement-engine";
import type { PeriodBalance, SettlementPeriod } from "@/types/settlement";
import { cn } from "@/ui/utils";
import { CheckIcon } from "lucide-react";

interface PeriodSelectorProps {
  /** Newest first. */
  periods: SettlementPeriod[];
  balances: PeriodBalance[];
  selected: string;
  onSelect: (periodId: string) => void;
}

export function PeriodSelector({
  periods,
  balances,
  selected,
  onSelect,
}: PeriodSelectorProps) {
  // With a single month, "All months" would show the same thing twice
  if (periods.length < 2) return null;

  const options = [
    { id: ALL_MONTHS, label: "All months", isSettled: false },
    ...periods.map((p) => ({
      id: p.id,
      label: formatPeriodLabel(p.year, p.month),
      isSettled:
        getSettlementStatus(balances.filter((b) => b.periodId === p.id)) ===
        "settled",
    })),
  ];

  return (
    <div
      role="group"
      aria-label="Month"
      className="flex gap-2 overflow-x-auto p-1 -mx-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {options.map(({ id, label, isSettled }) => (
        <button
          key={id}
          type="button"
          aria-pressed={selected === id}
          onClick={() => onSelect(id)}
          className={cn(
            "flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-sm font-medium whitespace-nowrap border transition-colors",
            selected === id
              ? "bg-foreground border-foreground text-background"
              : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          {label}
          {isSettled && (
            <CheckIcon
              className="size-3.5"
              aria-label="settled"
            />
          )}
        </button>
      ))}
    </div>
  );
}
