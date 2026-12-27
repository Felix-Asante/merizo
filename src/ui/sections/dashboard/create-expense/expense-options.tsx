"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { ExpenseMember } from "@/types/expenses";
import FormInput from "@/ui/shared/inputs/form-input";
import { cn } from "@/ui/utils";
import { formatDate } from "@/utils/activity-log";
import { REPEAT_TEXT } from "@/utils/expense/recurrence";
import type { ExpenseFormValues } from "@/validation/expense-validation";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { PaidBySection } from "./paid-by-section";
import { RepeatSection } from "./repeat-section";
import { SplitBetweenSection } from "./split-between-section";
import { SplitMethodSection } from "./split-method-section";

const METHOD_TEXT = {
  equal: "split equally",
  exact: "split by exact amounts",
  percentage: "split by percentage",
  shares: "split by shares",
};

interface ExpenseOptionsProps {
  members: ExpenseMember[];
  currentMemberId: string;
  defaultOpen: boolean;
  /** Only a new expense can start repeating. */
  canRepeat: boolean;
  /** Editing what repeats, not one of the expenses it added. */
  isRecurring: boolean;
}

/** Sums up who paid and how it's split in a line that opens the full options. */
export function ExpenseOptions({
  members,
  currentMemberId,
  defaultOpen,
  canRepeat,
  isRecurring,
}: ExpenseOptionsProps) {
  const { watch, formState } = useFormContext<ExpenseFormValues>();
  const { format, decimals } = useCurrency(watch("currency"));
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const [paidById, participantIds, method, amount, date, repeat] = watch([
    "paidById",
    "participantIds",
    "splitMethod",
    "amount",
    "date",
    "repeat",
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
    <section className="rounded-2xl bg-card">
      <button
        type="button"
        aria-expanded={showOptions}
        onClick={() => setIsOpen(!showOptions)}
        className="w-full flex items-center gap-4 rounded-2xl px-6 py-5 text-left hover:bg-accent transition-colors"
      >
        <span className="flex-1 min-w-0">
          <span className="block text-base">
            Paid by <strong>{name(paidById)}</strong>, {METHOD_TEXT[method]}{" "}
            between <strong>{people}</strong>
          </span>
          <span className="block text-sm text-muted-foreground mt-1">
            {date && `${isRecurring ? "Next on " : ""}${formatDate(date)}`}
            {repeat && `, repeats ${REPEAT_TEXT[repeat]}`}
            {method === "equal" && amount > 0 && count > 1 && (
              <>
                {" "}
                · {format(Number((amount / count).toFixed(decimals)))} each
              </>
            )}
          </span>
        </span>
        <span className="text-sm text-primary font-medium">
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
        <div className="border-t px-6 py-7 space-y-8">
          <div className="grid gap-6 sm:grid-cols-2">
            <PaidBySection members={members} />
            <SplitBetweenSection members={members} />
          </div>
          <SplitMethodSection members={members} />
          <div className="grid grid-cols-2 gap-4">
            <FormInput name="date"
              label={isRecurring ? "Next date" : "Date"}
              type="date" />
            <FormInput name="note" label="Note" placeholder="Optional" />
          </div>
          {canRepeat && <RepeatSection isRecurring={isRecurring} />}
        </div>
      )}
    </section>
  );
}
