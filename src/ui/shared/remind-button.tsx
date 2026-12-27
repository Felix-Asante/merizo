"use client";

import { useCurrency } from "@/hooks/use-currency";
import { remindToPay } from "@/services/notifications/reminder-actions";
import type { SettleMember } from "@/types/settlement";
import { toast } from "sonner";
import { ConfirmDialog } from "./confirm-dialog";

interface RemindButtonProps {
  groupId: string;
  /** Who owes the current member. */
  debtor: SettleMember | undefined;
  amount: number;
}

/** Hidden for people we can't email. */
export function RemindButton({ groupId, debtor, amount }: RemindButtonProps) {
  const { format } = useCurrency();
  if (!debtor || debtor.isGuest || debtor.hasLeft) return null;

  return (
    <ConfirmDialog
      trigger={
        <button
          type="button"
          aria-label={`Remind ${debtor.name}`}
          className="-my-1 py-1 text-sm font-medium text-primary hover:underline"
        >
          Remind
        </button>
      }
      title={`Remind ${debtor.name}?`}
      description={`We'll email them that they owe you ${format(amount)}.`}
      confirmLabel="Send reminder"
      onConfirm={async () => {
        const { error } = await remindToPay(groupId, debtor.id);
        if (!error) {
          toast.success("Reminder sent", { description: `To ${debtor.name}` });
        }
        return error;
      }}
    />
  );
}
