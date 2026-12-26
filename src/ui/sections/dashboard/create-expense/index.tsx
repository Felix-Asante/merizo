"use client";
"use memo";
import { Form } from "@/ui/base/form";
import {
  expenseSchema,
  type ExpenseFormValues,
} from "@/validation/expense-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ExpenseInfoSection } from "./expense-info-section";
import { ExpenseOptions } from "./expense-options";
import { ExpenseReceipt } from "./expense-receipt";
import { SubmitButton } from "./submit-button";
import type { ExpenseFormData } from "@/types/expenses";
import { useCurrency } from "@/hooks/use-currency";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { createExpense, updateExpense } from "@/services/expenses/expense-actions";
import { updateRecurringExpense } from "@/services/expenses/recurring-actions";
import { Logger } from "@/lib/logger";
import { getStartingSplits } from "@/utils/expense/split-calculator";
import { getToday } from "@/utils/date";
import type { RepeatFrequency } from "@/utils/expense/recurrence";
import { useRouter } from "next/navigation";

const logger = new Logger("ExpenseForm");

type LastChoices = Pick<ExpenseFormValues, "paidById" | "splitMethod">;
const storageKey = (groupId: string) => `merizo:last-expense:${groupId}`;

function readLastChoices(groupId: string): LastChoices | null {
  try {
    return JSON.parse(localStorage.getItem(storageKey(groupId)) ?? "null");
  } catch {
    return null;
  }
}

function saveLastChoices(groupId: string, values: LastChoices) {
  try {
    const { paidById, splitMethod } = values;
    localStorage.setItem(
      storageKey(groupId),
      JSON.stringify({ paidById, splitMethod }),
    );
  } catch {
    // Storage can be blocked. It's only a convenience.
  }
}

interface ExpenseFormProps {
  data: ExpenseFormData;
  /** Starts with this chosen and the options open. */
  defaultRepeat?: RepeatFrequency;
}

export function ExpenseForm({ data, defaultRepeat }: ExpenseFormProps) {
  const { groupId, currentMemberId, members, rates, expense } = data;
  const isRecurring = !!expense?.isRecurring;
  const [isSuccess, setIsSuccess] = useState(false);
  const router = useRouter();
  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    mode: "onChange",
    defaultValues: expense?.values ?? {
      title: "",
      amount: 0,
      date: "",
      note: "",
      paidById: currentMemberId,
      participantIds: members.map((m) => m.id),
      splitMethod: "equal",
      customSplits: {},
      repeat: defaultRepeat ?? null,
    },
  });

  useEffect(() => {
    if (expense) return;
    form.setValue("date", getToday());

    // Start from the choices used last time in this group
    const last = readLastChoices(groupId);
    if (members.some((m) => m.id === last?.paidById)) {
      form.setValue("paidById", last!.paidById);
    }
    if (last?.splitMethod === "percentage" || last?.splitMethod === "shares") {
      form.setValue("splitMethod", last.splitMethod);
    }
  }, [expense, form, groupId, members]);

  const splitMethod = form.watch("splitMethod");
  const participantIds = form.watch("participantIds");
  const amount = form.watch("amount");
  const { decimals, format } = useCurrency(form.watch("currency"));

  useEffect(() => {
    if (splitMethod === "equal") {
      form.setValue("customSplits", {});
      return;
    }

    const participants = participantIds ?? [];
    if (participants.length === 0) return;

    const currentSplits = form.getValues("customSplits");
    const needsInit = participants.some(
      (id) => currentSplits[id] === undefined,
    );

    if (!needsInit) return;

    const starting = getStartingSplits(
      splitMethod,
      amount,
      participants,
      decimals,
    );
    form.setValue(
      "customSplits",
      // Shares don't have to add up, so someone new leaves the others as they are
      splitMethod === "shares" ? { ...starting, ...currentSplits } : starting,
      { shouldValidate: true },
    );
  }, [splitMethod, participantIds, amount, decimals, form]);

  const handleSubmit = async (values: ExpenseFormValues) => {
    try {
      const { error } = expense
        ? await (isRecurring ? updateRecurringExpense : updateExpense)(
            groupId,
            expense.id,
            values,
          )
        : await createExpense(groupId, values);
      if (error) {
        toast.error(error);
        return;
      }

      if (!expense) saveLastChoices(groupId, values);
      setIsSuccess(true);
      toast.success(
        isRecurring
          ? "Recurring expense updated"
          : expense
            ? "Expense updated"
            : "Expense added",
        { description: `${format(values.amount)} for ${values.title}` },
      );
      setTimeout(
        () =>
          expense
            ? router.replace(
                isRecurring ? "/recurring" : `/expenses/${expense.id}`,
              )
            : router.push("/activity"),
        1000,
      );
    } catch (error) {
      logger.error("Failed to save expense", error as Error);
      toast.error("Something went wrong. Please try again.");
    }
  };

  return (
    <div className="max-w-3xl xl:max-w-5xl mx-auto">
      <PageNavbar
        title={
          isRecurring
            ? "Edit recurring expense"
            : expense
              ? "Edit expense"
              : "Add expense"
        }
        hasBack
      />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="grid grid-cols-1 gap-10 items-start xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-14"
        >
          <div className="space-y-8">
            <ExpenseInfoSection rates={rates} />
            <ExpenseOptions
              members={members}
              currentMemberId={currentMemberId}
              defaultOpen={!!expense || !!defaultRepeat}
              canRepeat={!expense || isRecurring}
              isRecurring={isRecurring}
            />
            <div className="hidden lg:block">
              <SubmitButton isEditing={!!expense} isSuccess={isSuccess} />
            </div>
          </div>
          <div className="xl:sticky xl:top-8">
            <ExpenseReceipt
              members={members}
              currentMemberId={currentMemberId}
            />
          </div>
          <div className="contents lg:hidden">
            <SubmitButton isEditing={!!expense} isSuccess={isSuccess} />
          </div>
        </form>
      </Form>
    </div>
  );
}
