"use client";

import { useCurrency } from "@/hooks/use-currency";
import { answerPayment } from "@/services/expenses/settlement-actions";
import type { PaymentToConfirm, SettleMember } from "@/types/settlement";
import { Button } from "@/ui/base/button";
import { formatDate } from "@/utils/activity-log";
import { useTransition } from "react";
import { toast } from "sonner";
import { UserAvatar } from "@/ui/shared/avatar";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";

interface PaymentRequestsProps {
  groupId: string;
  payments: PaymentToConfirm[];
  members: SettleMember[];
}

/** Payments others say they made to the current member. */
export function PaymentRequests({
  groupId,
  payments,
  members,
}: PaymentRequestsProps) {
  const { format } = useCurrency();
  const [isPending, startTransition] = useTransition();

  if (payments.length === 0) return null;

  const handleConfirm = ({ settlementIds, amount }: PaymentToConfirm) => {
    startTransition(async () => {
      try {
        const { error } = await answerPayment(groupId, settlementIds, true);
        if (error !== null) toast.error(error);
        else {
          toast.success("Payment confirmed", { description: format(amount) });
        }
      } catch {
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return (
    <section className="rounded-2xl border border-primary/30 bg-card p-5">
      <h2 className="text-lg font-semibold">
        {payments.length === 1
          ? "Did you get this payment?"
          : `Did you get these ${payments.length} payments?`}
      </h2>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">
        Confirm once the money has reached you.
      </p>
      <ul className="divide-y divide-border">
        {payments.map((payment) => {
          const { settlementIds, fromMemberId, note, date } = payment;
          const name =
            members.find((m) => m.id === fromMemberId)?.name ?? "Unknown";
          const amount = format(payment.amount);
          return (
            <li
              key={settlementIds[0]}
              className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              <UserAvatar name={name} />
              <div className="flex-1 min-w-40">
                <p className="text-sm font-medium break-words">
                  {name} paid you{" "}
                  <span className="font-semibold tabular-nums text-positive">
                    {amount}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground break-words">
                  {formatDate(date)}
                  {note && ` · ${note}`}
                </p>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <ConfirmDialog
                  trigger={
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 sm:flex-none"
                      disabled={isPending}
                      aria-label={`${amount} from ${name} not received`}
                    >
                      Not received
                    </Button>
                  }
                  title={`Didn't get ${amount}?`}
                  description={`The payment will be removed, and ${name} will owe you again.`}
                  confirmLabel="Remove payment"
                  destructive
                  onConfirm={async () => {
                    const { error } = await answerPayment(
                      groupId,
                      settlementIds,
                      false,
                    );
                    if (!error) {
                      toast.success("Payment removed", {
                        description: `${name} owes you ${amount} again`,
                      });
                    }
                    return error;
                  }}
                />
                <Button
                  size="sm"
                  className="flex-1 sm:flex-none"
                  disabled={isPending}
                  aria-label={`Confirm ${amount} from ${name}`}
                  onClick={() => handleConfirm(payment)}
                >
                  Confirm
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
