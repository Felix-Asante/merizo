"use client";
"use memo";

import {
  computeUserBalance,
  generateSuggestions,
  type SettlementSuggestion,
} from "@/lib/settlement-engine";
import { recordSettlement } from "@/services/expenses/expense-actions";
import type { SettlementPageData } from "@/types/settlement";
import { Button, buttonVariants } from "@/ui/base/button";
import type { ManualSettlementFormValues } from "@/validation/settlement-validation";
import { motion } from "framer-motion";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ManualSettlementModal } from "./manual-settlement-modal";
import { PeriodSelector } from "./period-selector";
import { SettleModal } from "./settle-modal";
import { SettleNavbar } from "./settle-navbar";
import { SettlementHistory } from "./settlement-history";
import { SettlementOptions } from "./settlement-options";
import { SettlementOverviewCard } from "./settlement-overview-card";

interface SettleUpProps {
  settlementData: SettlementPageData;
  groupId: string;
}

export function SettleUp({ settlementData, groupId }: SettleUpProps) {
  const { currentUserMemberId, members, periods, balances, settlements } =
    settlementData;

  const [periodId, setPeriodId] = useState(
    () =>
      (
        periods.find(
          (p) =>
            p.month === new Date().getMonth() &&
            p.year === new Date().getFullYear(),
        ) ?? periods[0]
      )?.id ?? "",
  );
  const [confirmTarget, setConfirmTarget] =
    useState<SettlementSuggestion | null>(null);
  const [manualModalOpen, setManualModalOpen] = useState(false);

  const periodBalances = balances.filter((b) => b.periodId === periodId);
  const balance = computeUserBalance(periodBalances, currentUserMemberId);
  const suggestions = generateSuggestions(periodBalances);

  const handleSettle = async (values: ManualSettlementFormValues) => {
    const result = await recordSettlement(groupId, values);

    if (result.error) {
      toast.error(result.error.message);
      throw result.error;
    }

    toast.success("Settlement recorded!");
  };

  const handleSettleSuggestion = (
    suggestion: SettlementSuggestion,
    amount: number,
    note: string,
  ) =>
    handleSettle({
      periodId,
      fromId: suggestion.from,
      toId: suggestion.to,
      amount,
      note,
      date: new Date().toISOString().split("T")[0],
    });

  if (periods.length === 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <SettleNavbar />
        <section className="rounded-2xl bg-card border border-border/50 p-6 text-center">
          <p className="text-sm font-semibold mb-1">Nothing to settle yet</p>
          <p className="text-xs text-muted-foreground mb-4">
            Balances appear here once your group has expenses.
          </p>
          <Link href="/expenses" className={buttonVariants({ size: "sm" })}>
            Add Expense
          </Link>
        </section>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="max-w-2xl mx-auto"
    >
      <SettleNavbar />

      <div className="space-y-4">
        <PeriodSelector
          periods={periods}
          balances={balances}
          selected={periodId}
          onSelect={setPeriodId}
        />

        <SettlementOverviewCard
          balance={balance}
          periodId={periodId}
          periods={periods}
          balances={balances}
        />

        <SettlementOptions
          suggestions={suggestions}
          members={members}
          currentUserMemberId={currentUserMemberId}
          periodId={periodId}
          periods={periods}
          onSettle={setConfirmTarget}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.15 }}
        >
          <Button
            variant="outline"
            onClick={() => setManualModalOpen(true)}
            className="w-full h-11 rounded-xl"
          >
            <PlusIcon className="size-4" />
            Record Custom Settlement
          </Button>
        </motion.div>

        <SettlementHistory settlements={settlements} members={members} />
      </div>

      <SettleModal
        open={confirmTarget !== null}
        onClose={() => setConfirmTarget(null)}
        suggestion={confirmTarget}
        members={members}
        onConfirm={handleSettleSuggestion}
      />

      <ManualSettlementModal
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        members={members}
        periods={periods}
        onSubmit={handleSettle}
      />
    </motion.div>
  );
}
