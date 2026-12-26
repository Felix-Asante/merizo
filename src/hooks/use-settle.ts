import {
  recordSettlement,
  undoSettlement,
} from "@/services/expenses/settlement-actions";
import type { ManualSettlementFormValues } from "@/validation/settlement-validation";
import { useCurrency } from "./use-currency";
import { toast } from "sonner";

/** Records a payment and offers to undo it. Throws if it wasn't saved. */
export function useSettle(groupId: string) {
  const { format } = useCurrency();

  return async (values: ManualSettlementFormValues) => {
    const { error, data } = await recordSettlement(groupId, values);
    if (error !== null) {
      toast.error(error);
      throw new Error(error);
    }

    toast.success("Payment recorded", {
      description: data.isConfirmed
        ? format(values.amount)
        : `${format(values.amount)}, waiting to be confirmed`,
      duration: 8000,
      action: {
        label: "Undo",
        onClick: async () => {
          const undo = await undoSettlement(groupId, data.settlementIds);
          if (undo.error !== null) toast.error(undo.error);
          else {
            toast.success("Payment undone", {
              description: format(values.amount),
            });
          }
        },
      },
    });
  };
}
