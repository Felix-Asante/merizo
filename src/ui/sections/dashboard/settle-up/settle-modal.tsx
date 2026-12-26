"use client";

import { cleanAmountInput } from "@/utils/money";
import { useCurrency } from "@/hooks/use-currency";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  Loader2Icon,
} from "lucide-react";
import { Modal } from "@/ui/shared/modal";
import { Button } from "@/ui/base/button";
import { Input } from "@/ui/base/input";
import { UserAvatar } from "@/ui/shared/avatar";
import { cn } from "@/ui/utils";
import type { SettlementSuggestion } from "@/lib/settlement-engine";
import type { SettleMember } from "@/types/settlement";

interface SettleModalProps {
  open: boolean;
  onClose: () => void;
  suggestion: SettlementSuggestion | null;
  members: SettleMember[];
  onConfirm: (
    suggestion: SettlementSuggestion,
    amount: number,
    note: string,
  ) => Promise<void>;
}

export function SettleModal({
  open,
  onClose,
  suggestion,
  members,
  onConfirm,
}: SettleModalProps) {
  const { symbol, format } = useCurrency();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isPartial, setIsPartial] = useState(false);
  const [customAmount, setCustomAmount] = useState("");
  const [note, setNote] = useState("");

  const getMember = (id: string) => members.find((m) => m.id === id);
  const getName = (id: string) => {
    const m = getMember(id);
    return m?.isCurrentUser ? "You" : (m?.name ?? "Unknown");
  };

  const handleClose = () => {
    if (isLoading) return;
    setIsSuccess(false);
    setIsPartial(false);
    setCustomAmount("");
    setNote("");
    onClose();
  };

  const handleConfirm = async () => {
    if (!suggestion) return;
    const amount = isPartial
      ? parseFloat(customAmount) || 0
      : suggestion.amount;
    if (amount <= 0 || amount > suggestion.amount) return;

    setIsLoading(true);
    try {
      await onConfirm(suggestion, amount, note);
      setIsSuccess(true);
      setTimeout(handleClose, 1200);
    } catch {
      // handled by parent
    } finally {
      setIsLoading(false);
    }
  };

  if (!suggestion) return null;

  const settlementAmount = isPartial
    ? parseFloat(customAmount) || 0
    : suggestion.amount;
  const isValidAmount =
    settlementAmount > 0 && settlementAmount <= suggestion.amount;

  const content = (
    <div className="px-4 lg:px-5 pb-6">
      <AnimatePresence mode="wait">
        {isSuccess ? (
          <motion.div
            key="success"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center py-8 gap-3"
          >
            <div className="size-16 rounded-full bg-positive/15 flex items-center justify-center">
              <CheckCircle2Icon className="size-8 text-positive" />
            </div>
            <p className="text-base font-semibold">Payment recorded</p>
          </motion.div>
        ) : (
          <div
            key="confirm"
            className="space-y-5"
          >
            <div className="flex items-center justify-center gap-4 py-4">
              <div className="flex flex-col items-center gap-1.5">
                <UserAvatar
                  name={getMember(suggestion.from)?.name ?? ""}
                  size="lg"
                />
                <span className="text-xs font-medium">
                  {getName(suggestion.from)}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ArrowRightIcon className="size-5 text-muted-foreground" />
                <span className="text-lg font-semibold text-primary">
                  {format(suggestion.amount)}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <UserAvatar
                  name={getMember(suggestion.to)?.name ?? ""}
                  size="lg"
                />
                <span className="text-xs font-medium">
                  {getName(suggestion.to)}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPartial(false);
                  setCustomAmount("");
                }}
                className={cn(
                  "flex-1 py-2 text-xs font-medium rounded-[10px] border transition-colors",
                  !isPartial
                    ? "bg-primary/10 border-primary/30 text-primary"
                    : "bg-card border-border/50 text-muted-foreground hover:bg-accent",
                )}
              >
                Full ({format(suggestion.amount)})
              </button>
              <button
                type="button"
                onClick={() => setIsPartial(true)}
                className={cn(
                  "flex-1 py-2 text-xs font-medium rounded-[10px] border transition-colors",
                  isPartial
                    ? "bg-primary/10 border-primary/30 text-primary"
                    : "bg-card border-border/50 text-muted-foreground hover:bg-accent",
                )}
              >
                Custom amount
              </button>
            </div>

            <AnimatePresence>
              {isPartial && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-2">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">
                        {symbol}
                      </span>
                      <Input
                        type="text"
                        inputMode="decimal"
                        value={customAmount}
                        onChange={(e) => {
                          const raw = cleanAmountInput(e.target.value);
                          if (raw !== null) setCustomAmount(raw);
                        }}
                        aria-label="Amount"
                        placeholder="0.00"
                        className="h-11 rounded-[10px] pl-14"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Max: {format(suggestion.amount)}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-label="Note"
              placeholder="Add a note (optional)"
              className="h-10 rounded-[10px] text-sm"
            />

            <Button
              onClick={handleConfirm}
              disabled={isLoading || !isValidAmount}
              className="w-full h-11 rounded-[10px]"
            >
              {isLoading ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  Settling...
                </>
              ) : (
                `Settle ${format(settlementAmount)}`
              )}
            </Button>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <Modal open={open} onClose={handleClose} title="Settle up">
      {content}
    </Modal>
  );
}
