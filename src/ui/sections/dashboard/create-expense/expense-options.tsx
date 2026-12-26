"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { ExpenseMember } from "@/types/expenses";
import FormInput from "@/ui/shared/inputs/form-input";
import { cn } from "@/ui/utils";
import { formatDate } from "@/utils/activity-log";
import type { ExpenseFormValues } from "@/validation/expense-validation";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { PaidBySection } from "./paid-by-section";
import { SplitBetweenSection } from "./split-between-section";
import { SplitMethodSection } from "./split-method-section";
import { SplitPreview } from "./split-preview";

const METHOD_TEXT = {
  equal: "split equally",
  exact: "split by exact amounts",
  percentage: "split by percentage",
};

interface ExpenseOptionsProps {
  members: ExpenseMember[];
  currentMemberId: string;
  defaultOpen: boolean;
}

/** Sums up who paid and how it's split in a line that opens the full options. */
export function ExpenseOptions({
  members,
  currentMemberId,
  defaultOpen,
}: ExpenseOptionsProps) {
  const { watch, formState } = useFormContext<ExpenseFormValues>();
  const { format, decimals } = useCurrency();
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const [paidById, participantIds, method, amount, date] = watch([
    "paidById",
    "participantIds",
    "splitMethod",
    "amount",
    "date",
  ]);
  const { errors } = formState;
  const hasError = !!(
    errors.paidById ||
    errors.participantIds ||
    errors.customSplits ||
    errors.date
  );
  const showOptions = isOpen || hasError;

  const name = (id: string) =>
    id === currentMemberId
      ? "you"
      : (members.find((m) => m.id === id)?.name ?? "someone");
  const count = participantIds.length;
  const people =
    count === members.length && count > 1
      ? "everyone"
      : count === 1
        ? name(participantIds[0])
        : `${count} people`;

  return (
    <>
      <button
        type="button"
        aria-expanded={showOptions}
        onClick={() => setIsOpen(!showOptions)}
        className="w-full flex items-center gap-3 rounded-2xl bg-card border border-border/50 p-4 text-left hover:bg-accent/50 transition-colors"
      >
        <span className="flex-1 min-w-0">
          <span className="block text-sm">
            Paid by <strong>{name(paidById)}</strong>, {METHOD_TEXT[method]}{" "}
            between <strong>{people}</strong>
          </span>
          <span className="block text-xs text-muted-foreground mt-1">
            {date && formatDate(date)}
            {method === "equal" && amount > 0 && count > 1 && (
              <>
                {" "}
                · {format(Number((amount / count).toFixed(decimals)))} each
              </>
            )}
          </span>
        </span>
        <span className="text-xs text-primary font-medium">
          {showOptions ? "Hide" : "Change"}
        </span>
        <ChevronDownIcon
          className={cn(
            "size-4 text-muted-foreground transition-transform",
            showOptions && "rotate-180",
          )}
        />
      </button>

      {showOptions && (
        <>
          <PaidBySection members={members} />
          <SplitBetweenSection members={members} />
          <SplitMethodSection members={members} />
          <SplitPreview members={members} currentUserId={currentMemberId} />
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-card border border-border/50 p-4">
            <FormInput name="date" label="Date" type="date" />
            <FormInput name="note" label="Note" placeholder="Optional" />
          </div>
        </>
      )}
    </>
  );
}
