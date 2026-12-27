"use client";

import { undoSettlement } from "@/services/expenses/settlement-actions";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import { toast } from "sonner";
import { formatDate } from "@/utils/activity-log";
import { useCurrency } from "@/hooks/use-currency";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDownIcon, ArrowRightIcon, HourglassIcon } from "lucide-react";
import { cn } from "@/ui/utils";
import { UserAvatar } from "@/ui/shared/avatar";
import { formatPeriodLabel } from "@/lib/settlement-engine";
import type { SettleMember, SettlementRecord } from "@/types/settlement";

interface SettlementHistoryProps {
  groupId: string;
  settlements: SettlementRecord[];
  members: SettleMember[];
  isAdmin: boolean;
}

export function SettlementHistory({
  groupId,
  settlements,
  members,
  isAdmin,
}: SettlementHistoryProps) {
  const { format } = useCurrency();
  const [expanded, setExpanded] = useState(true);

  const getMember = (id: string) => members.find((m) => m.id === id);
  const getName = (id: string) => {
    const m = getMember(id);
    return m?.isCurrentUser ? "You" : (m?.name ?? "Unknown");
  };

  const canUndo = (record: SettlementRecord) =>
    record.periodStatus === "open" &&
    (isAdmin ||
      !!getMember(record.fromMemberId)?.isCurrentUser ||
      !!getMember(record.toMemberId)?.isCurrentUser);

  const isWaiting = (record: SettlementRecord) =>
    !record.isConfirmed &&
    record.periodStatus === "open" &&
    !getMember(record.toMemberId)?.hasLeft;

  if (settlements.length === 0) return null;

  return (
    <section className="rounded-2xl bg-card overflow-hidden">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 sm:px-7 py-5 sm:py-7 hover:bg-accent transition-colors"
      >
        <div className="flex items-center gap-2">
                    <div className="text-left">
            <h2 className="text-lg font-medium">Payments</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {settlements.length} recorded
            </p>
          </div>
        </div>
        <ChevronDownIcon
          className={cn(
            "size-4 text-muted-foreground transition-transform duration-200",
            expanded && "rotate-180",
          )}
        />
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 sm:px-7 pb-2 divide-y">
              {settlements.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center gap-4 py-4"
                >
                  <UserAvatar
                    name={getMember(record.fromMemberId)?.name ?? ""}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-sm">
                      <span className="font-medium truncate">
                        {getName(record.fromMemberId)}
                      </span>
                      <ArrowRightIcon className="size-3 text-muted-foreground shrink-0" />
                      <span className="font-medium truncate">
                        {getName(record.toMemberId)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs px-1.5 py-0.5 rounded-full bg-muted/50 text-muted-foreground">
                        {formatPeriodLabel(
                          record.periodYear,
                          record.periodMonth,
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(record.settledOn ?? record.createdAt)}
                      </span>
                    </div>
                    {isWaiting(record) && (
                      <p className="flex items-center gap-1 text-xs text-amber-300 mt-1">
                        <HourglassIcon className="size-3 shrink-0" />
                        {getMember(record.toMemberId)?.isCurrentUser
                          ? "Waiting for you to confirm"
                          : `Waiting for ${getName(record.toMemberId)} to confirm`}
                      </p>
                    )}
                    {record.note && (
                      <p className="text-xs text-muted-foreground mt-1 break-words">
                        {record.note}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-semibold tabular-nums">
                      {format(record.amount)}
                    </span>
                    {canUndo(record) && (
                      <ConfirmDialog
                        trigger={
                          <button
                            type="button"
                            className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                          >
                            Undo
                          </button>
                        }
                        title="Undo this settlement?"
                        description={`The ${format(record.amount)} payment will be removed and the debt will come back.`}
                        confirmLabel="Undo settlement"
                        destructive
                        onConfirm={async () => {
                          const { error } = await undoSettlement(
                            groupId,
                            [record.settlementId],
                          );
                          if (!error) toast.success("Payment undone");
                          return error;
                        }}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
