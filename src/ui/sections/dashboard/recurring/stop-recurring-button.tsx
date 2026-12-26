"use client";

import { stopRecurringExpense } from "@/services/expenses/recurring-actions";
import { Button } from "@/ui/base/button";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import { toast } from "sonner";

interface StopRecurringButtonProps {
  groupId: string;
  recurringId: string;
  title: string;
}

export function StopRecurringButton({
  groupId,
  recurringId,
  title,
}: StopRecurringButtonProps) {
  return (
    <ConfirmDialog
      trigger={
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          aria-label={`Stop ${title}`}
        >
          Stop
        </Button>
      }
      title={`Stop "${title}"?`}
      description="It won't be added again. The expenses it already added stay."
      confirmLabel="Stop repeating"
      destructive
      onConfirm={async () => {
        const { error } = await stopRecurringExpense(groupId, recurringId);
        if (error) return error;
        toast.success(`"${title}" won't repeat anymore`);
        return null;
      }}
    />
  );
}
