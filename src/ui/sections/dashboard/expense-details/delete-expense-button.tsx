"use client";

import { deleteExpense } from "@/services/expenses/expense-actions";
import { Button } from "@/ui/base/button";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface DeleteExpenseButtonProps {
  groupId: string;
  expenseId: string;
  title: string;
  isRepeating: boolean;
}

export function DeleteExpenseButton({
  groupId,
  expenseId,
  title,
  isRepeating,
}: DeleteExpenseButtonProps) {
  const router = useRouter();

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" className="text-destructive">
          <Trash2Icon className="size-4" />
          Delete
        </Button>
      }
      title={`Delete "${title}"?`}
      description={`Everyone's balances will change. You can't bring it back from the app.${
        isRepeating ? " It will still be added again next time." : ""
      }`}
      confirmLabel="Delete"
      destructive
      onConfirm={async () => {
        const { error } = await deleteExpense(groupId, expenseId);
        if (error) return error;
        toast.success("Expense deleted", { description: title });
        router.replace("/activity");
        return null;
      }}
    />
  );
}
