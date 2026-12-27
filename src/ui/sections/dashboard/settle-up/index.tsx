"use client";
"use memo";

import { useSettle } from "@/hooks/use-settle";
import {
  ALL_MONTHS,
  combineSuggestions,
  computeUserBalance,
  getPaymentsToConfirm,
  getPeriodLabel,
  getSettlementProgress,
  type CombinedSuggestion,
  type SettlementSuggestion,
} from "@/lib/settlement-engine";
import type { SettlementPageData } from "@/types/settlement";
import { Button, buttonVariants } from "@/ui/base/button";
import { PlusIcon } from "lucide-react";
import { BalanceCard } from "@/ui/shared/balance-card";
import { SettledCard } from "@/ui/shared/settled-card";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { getToday } from "@/utils/date";
import Link from "next/link";
import { useState } from "react";
import { ClosedMonths, CloseMonth } from "./month-status";
import { ManualSettlementModal } from "./manual-settlement-modal";
import { PaymentRequests } from "./payment-requests";
import { PeriodSelector } from "./period-selector";
import { SettleModal } from "./settle-modal";
import { SettlementHistory } from "./settlement-history";
import { SettlementOptions } from "./settlement-options";

interface SettleUpProps {
  settlementData: SettlementPageData;
  groupId: string;
}

export function SettleUp({ settlementData, groupId }: SettleUpProps) {
  const {
    currentUserMemberId,
    isAdmin,
    members,
    periods,
    closedPeriods,
    balances,
    settlements,
  } = settlementData;

  const settle = useSettle(groupId);
  const [selectedId, setSelectedId] = useState(ALL_MONTHS);
  const [confirmTarget, setConfirmTarget] =
    useState<CombinedSuggestion | null>(null);
  const [manualModalOpen, setManualModalOpen] = useState(false);

  // The selected month disappears from the list when it's closed
  const selectedPeriod =
    periods.length === 1
      ? periods[0]
      : periods.find((p) => p.id === selectedId);
  const periodId = selectedPeriod?.id ?? ALL_MONTHS;
  const periodLabel = getPeriodLabel(periodId, periods);

  const shownPeriods = selectedPeriod ? [selectedPeriod] : periods;
  const shownBalances = selectedPeriod
    ? balances.filter((b) => b.periodId === periodId)
    : balances;
  const suggestions = combineSuggestions(shownBalances, shownPeriods);

  const handleSettleSuggestion = (
    suggestion: SettlementSuggestion,
    amount: number,
    note: string,
  ) =>
    settle({
      periodId,
      fromId: suggestion.from,
      toId: suggestion.to,
      amount,
      note,
      date: getToday(),
    });

  const people = members.filter((m) => !m.hasLeft).map((m) => m.name);

  if (periods.length === 0) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <PageNavbar title="Settle up" />
        <section className="rounded-2xl bg-card p-6 text-center">
          <p className="text-sm font-semibold mb-1">{closedPeriods.length > 0
              ? "Every month is closed"
              : "Nothing to settle yet"}
          </p>
          <p className="text-xs text-muted-foreground mb-4">
            Balances appear here when your group has open expenses.
          </p>
          <Link href="/expenses" className={buttonVariants({ size: "sm" })}>
            Add expense
          </Link>
        </section>
        <SettlementHistory
          groupId={groupId}
          settlements={settlements}
          members={members}
          isAdmin={isAdmin}
        />
        <ClosedMonths
          groupId={groupId}
          periods={closedPeriods}
          isAdmin={isAdmin}
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <PageNavbar title="Settle up" />

      <div className="space-y-6">
        <PaymentRequests
          groupId={groupId}
          payments={getPaymentsToConfirm(settlements, currentUserMemberId)}
          members={members}
        />
        <PeriodSelector
          periods={periods}
          balances={balances}
          selected={periodId}
          onSelect={setSelectedId}
        />

        {suggestions.length === 0 ? (
          <SettledCard
            title="All settled up"
            text={
              selectedPeriod
                ? `Nobody owes anything for ${periodLabel}.`
                : "Nobody in the group owes anything."
            }
            people={people}
          />
        ) : (
          <BalanceCard
            balance={computeUserBalance(shownBalances, currentUserMemberId)}
            debts={suggestions.filter(
              (s) =>
                s.from === currentUserMemberId || s.to === currentUserMemberId,
            )}
            members={members}
            currentMemberId={currentUserMemberId}
            people={people}
            period={periodLabel}
            progress={getSettlementProgress(shownBalances)}
          />
        )}

        <div className="space-y-6">
          <div className="space-y-6">
            <SettlementOptions
              groupId={groupId}
              suggestions={suggestions}
              members={members}
              currentUserMemberId={currentUserMemberId}
              isAdmin={isAdmin}
              onSettle={setConfirmTarget}
            />
            <Button
              variant="outline"
              onClick={() => setManualModalOpen(true)}
              className="w-full"
            >
              <PlusIcon className="size-4" />
              Record another payment
            </Button>
            {isAdmin && (
              <CloseMonth
                groupId={groupId}
                period={selectedPeriod}
                balances={shownBalances}
              />
            )}
          </div>
          <div className="space-y-6">
            <SettlementHistory
              groupId={groupId}
              settlements={settlements}
              members={members}
              isAdmin={isAdmin}
            />

            <ClosedMonths
              groupId={groupId}
              periods={closedPeriods}
              isAdmin={isAdmin}
            />
          </div>
        </div>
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
        isAdmin={isAdmin}
        onSubmit={settle}
      />
    </div>
  );
}
