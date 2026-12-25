"use client";
"use memo";
import { Form } from "@/ui/base/form";
import {
  expenseSchema,
  type ExpenseFormValues,
} from "@/validation/expense-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ExpenseInfoSection } from "./expense-info-section";
import { PaidBySection } from "./paid-by-section";
import { SplitBetweenSection } from "./split-between-section";
import { SplitMethodSection } from "./split-method-section";
import { SplitPreview } from "./split-preview";
import { SubmitButton } from "./submit-button";
import type { ExpenseFormData } from "@/types/expenses";
import { useCurrency } from "@/hooks/use-currency";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { createExpense, updateExpense } from "@/services/expenses/expense-actions";
import { Logger } from "@/lib/logger";
import { distributeEvenly } from "@/utils/expense/split-calculator";
import { useRouter } from "next/navigation";

const logger = new Logger("ExpenseForm");

export function ExpenseForm({ data }: { data: ExpenseFormData }) {
  const { groupId, currentMemberId, members, expense } = data;
  const [isSuccess, setIsSuccess] = useState(false);
  const router = useRouter();
  const { decimals } = useCurrency();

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
    },
  });

  useEffect(() => {
    if (!form.getValues("date")) {
      form.setValue("date", new Date().toISOString().split("T")[0]);
    }
  }, [form]);

  const splitMethod = form.watch("splitMethod");
  const participantIds = form.watch("participantIds");
  const amount = form.watch("amount");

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

    form.setValue(
      "customSplits",
      distributeEvenly(splitMethod === "exact" ? amount : 100, participants, splitMethod === "exact" ? decimals : 2),
      { shouldValidate: true },
    );
  }, [splitMethod, participantIds, amount, decimals, form]);

  const handleSubmit = async (values: ExpenseFormValues) => {
    try {
      const { error } = expense
        ? await updateExpense(groupId, expense.id, values)
        : await createExpense(groupId, values);
      if (error) {
        toast.error(error);
        return;
      }

      setIsSuccess(true);
      toast.success(expense ? "Expense updated" : "Expense added successfully!");
      setTimeout(
        () =>
          expense
            ? router.replace(`/expenses/${expense.id}`)
            : router.push("/activity"),
        1000,
      );
    } catch (error) {
      logger.error("Failed to save expense", error as Error);
      toast.error("Something went wrong. Please try again.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="max-w-2xl mx-auto"
    >
      <PageNavbar title={expense ? "Edit Expense" : "Add Expense"} />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <ExpenseInfoSection />
          <PaidBySection
            members={members}
          />
          <SplitBetweenSection
            members={members}
          />
          <SplitMethodSection members={members} />
          <SplitPreview
            members={members}
            currentUserId={currentMemberId}
          />
          <SubmitButton
            isLoading={form.formState.isSubmitting}
            isEditing={!!expense}
            isSuccess={isSuccess}
          />
        </form>
      </Form>
    </motion.div>
  );
}
