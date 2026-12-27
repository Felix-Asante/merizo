"use client";

import { Button } from "@/ui/base/button";
import type { ExpenseFormValues } from "@/validation/expense-validation";
import { useFormContext } from "react-hook-form";

interface SubmitButtonProps {
  isSuccess: boolean;
  isEditing: boolean;
}

export function SubmitButton({ isSuccess, isEditing }: SubmitButtonProps) {
  const { formState, watch } = useFormContext<ExpenseFormValues>();
  const [
    amount,
    currency,
    exchangeRate,
    title,
    category,
    paidById,
    participantIds,
  ] = watch([
    "amount",
    "currency",
    "exchangeRate",
    "title",
    "category",
    "paidById",
    "participantIds",
  ]);
  const isSaving = formState.isSubmitting || isSuccess;
  const missing =
    amount <= 0
      ? "Enter an amount"
      : currency && !exchangeRate
        ? "Enter the exchange rate"
        : !title.trim()
          ? "Add a title"
          : !category
            ? "Choose a category"
            : !paidById
              ? "Choose who paid"
              : participantIds.length === 0
                ? "Choose who shares this"
                : "Check the split";

  return (
    <div className="sticky bottom-16 lg:static -mx-4 px-4 py-3 lg:m-0 lg:p-0 bg-background border-t lg:border-0 z-10 flex flex-col lg:flex-row-reverse lg:justify-end lg:items-center gap-2 lg:gap-4">
      {!formState.isValid && (
        <p role="status" className="text-sm text-muted-foreground text-center">
          {missing}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={!formState.isValid || isSaving}
        className="w-full lg:w-auto"
      >
        {isSaving ? "Saving..." : isEditing ? "Save changes" : "Add expense"}
      </Button>
    </div>
  );
}
