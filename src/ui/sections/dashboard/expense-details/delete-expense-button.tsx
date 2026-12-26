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
}

export function DeleteExpenseButton({
  groupId,
  expenseId,
  title,
}: DeleteExpenseButtonProps) {
  const router = useRouter();

  return (
    <ConfirmDialog
      trigger={
        <Button
          variant="outline"
          className="h-11 rounded-xl text-destructive hover:text-destructive"
        >
          <Trash2Icon className="size-4" />
          Delete
        </Button>
      }
      title={`Delete "${title}"?`}
      description="Everyone's balances will change. You can't bring it back from the app."
      confirmLabel="Delete"
      destructive
      onConfirm={async () => {
        const { error } = await deleteExpense(groupId, expenseId);
        if (error) return error;
        toast.success("Expense deleted");
        router.replace("/activity");
        return null;
      }}
    />
  );
}
