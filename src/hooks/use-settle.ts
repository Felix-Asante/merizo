import {
  recordSettlement,
  undoSettlement,
} from "@/services/expenses/settlement-actions";
import type { ManualSettlementFormValues } from "@/validation/settlement-validation";
import { toast } from "sonner";

/** Records a payment and offers to undo it. Throws if it wasn't saved. */
export function useSettle(groupId: string) {
  return async (values: ManualSettlementFormValues) => {
    const { error, data } = await recordSettlement(groupId, values);
    if (error !== null) {
      toast.error(error);
      throw new Error(error);
    }

    toast.success("Payment recorded", {
      duration: 8000,
      action: {
        label: "Undo",
        onClick: async () => {
          const undo = await undoSettlement(groupId, data.settlementIds);
          if (undo.error !== null) toast.error(undo.error);
          else toast.success("Payment undone");
        },
      },
    });
  };
}
