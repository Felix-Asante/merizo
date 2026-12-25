"use client";

import { undoSettlement } from "@/services/expenses/settlement-actions";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import { toast } from "sonner";
import { useCurrency } from "@/hooks/use-currency";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDownIcon, ArrowRightIcon, HistoryIcon } from "lucide-react";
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
  const [expanded, setExpanded] = useState(false);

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

  if (settlements.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: 0.2 }}
      className="rounded-2xl bg-card border border-border/50 overflow-hidden"
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <HistoryIcon className="size-4 text-muted-foreground" />
          <div className="text-left">
            <h3 className="text-sm font-semibold">Settlement History</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {settlements.length} record
              {settlements.length !== 1 ? "s" : ""}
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
            <div className="px-4 pb-4 space-y-2">
              {settlements.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/30"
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
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted/50 text-muted-foreground">
                        {formatPeriodLabel(
                          record.periodYear,
                          record.periodMonth,
                        )}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(
                          record.settledOn
                            ? `${record.settledOn}T00:00`
                            : record.createdAt,
                        ).toLocaleDateString()}
                      </span>
                    </div>
                    {record.note && (
                      <p className="text-xs text-muted-foreground mt-1 break-words">
                        {record.note}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-semibold text-emerald-400">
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
                            record.settlementId,
                          );
                          if (!error) toast.success("Settlement undone");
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
    </motion.section>
  );
}
