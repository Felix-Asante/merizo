"use client";

import { useFormContext } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import { CheckIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/ui/base/button";
import type { ExpenseFormValues } from "@/validation/expense-validation";

interface SubmitButtonProps {
  isLoading: boolean;
  isSuccess: boolean;
  isEditing: boolean;
}

export function SubmitButton({
  isLoading,
  isSuccess,
  isEditing,
}: SubmitButtonProps) {
  const { formState, watch } = useFormContext<ExpenseFormValues>();
  const [amount, title, participantIds] = watch([
    "amount",
    "title",
    "participantIds",
  ]);
  const isDisabled = !formState.isValid || isLoading || isSuccess;

  const missing =
    amount <= 0
      ? "Enter an amount"
      : !title.trim()
        ? "Add a title"
        : participantIds.length === 0
          ? "Choose who shares this"
          : "Check the split";

  return (
    <div className="sticky bottom-16 lg:bottom-0 -mx-4 px-4 pt-3 pb-6 bg-background/80 backdrop-blur-lg border-t border-border/50 mt-4 z-10">
      {!formState.isValid && (
        <p role="status" className="text-xs text-muted-foreground text-center mb-2">
          {missing}
        </p>
      )}
      <Button
        type="submit"
        disabled={isDisabled}
        className="w-full h-12 text-base font-semibold rounded-xl"
      >
        <AnimatePresence mode="wait">
          {isSuccess ? (
            <motion.span
              key="success"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-2"
            >
              <CheckIcon className="size-5" />
              {isEditing ? "Saved!" : "Added!"}
            </motion.span>
          ) : isLoading ? (
            <span
              key="loading"
              className="flex items-center gap-2"
            >
              <Loader2Icon className="size-5 animate-spin" />
              {isEditing ? "Saving..." : "Adding..."}
            </span>
          ) : (
            <span
              key="idle"
            >
              {isEditing ? "Save Changes" : "Add Expense"}
            </span>
          )}
        </AnimatePresence>
      </Button>
    </div>
  );
}
