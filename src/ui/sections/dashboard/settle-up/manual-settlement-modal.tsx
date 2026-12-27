"use client";

import { getToday } from "@/utils/date";
import { cleanAmountInput } from "@/utils/money";
import { useCurrency } from "@/hooks/use-currency";
import { useState } from "react";
import { useForm, useFormContext, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  CheckCircle2Icon,
  Loader2Icon,
  CalendarIcon,
} from "lucide-react";
import { cn } from "@/ui/utils";
import { Modal } from "@/ui/shared/modal";
import { Button } from "@/ui/base/button";
import { Input } from "@/ui/base/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/ui/base/form";
import FormInput from "@/ui/shared/inputs/form-input";
import { UserAvatar } from "@/ui/shared/avatar";
import { formatPeriodLabel } from "@/lib/settlement-engine";
import {
  manualSettlementSchema,
  type ManualSettlementFormValues,
} from "@/validation/settlement-validation";
import type { SettleMember, SettlementPeriod } from "@/types/settlement";

interface ManualSettlementModalProps {
  open: boolean;
  onClose: () => void;
  members: SettleMember[];
  periods: SettlementPeriod[];
  isAdmin: boolean;
  onSubmit: (data: ManualSettlementFormValues) => Promise<void>;
}

export function ManualSettlementModal({
  open,
  onClose,
  members,
  periods,
  isAdmin,
  onSubmit,
}: ManualSettlementModalProps) {
  const [isSuccess, setIsSuccess] = useState(false);

  const myId = members.find((m) => m.isCurrentUser)?.id ?? "";

  const form = useForm<ManualSettlementFormValues>({
    resolver: zodResolver(manualSettlementSchema),
    mode: "onChange",
    defaultValues: {
      periodId: periods[0]?.id ?? "",
      fromId: isAdmin ? "" : myId,
      toId: "",
      amount: 0,
      note: "",
      date: getToday(),
    },
  });

  const [fromId, toId] = useWatch({
    control: form.control,
    name: ["fromId", "toId"],
  });
  const canRecord = isAdmin || fromId === myId || toId === myId;

  const handleClose = () => {
    form.reset();
    setIsSuccess(false);
    onClose();
  };

  const handleSubmit = async (data: ManualSettlementFormValues) => {
    try {
      await onSubmit(data);
      setIsSuccess(true);
      setTimeout(handleClose, 1200);
    } catch {
      // handled by parent
    }
  };

  const content = isSuccess ? (
    <div className="px-4 lg:px-5 pb-6">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex flex-col items-center py-8 gap-3"
      >
        <div className="size-16 rounded-full bg-positive/15 flex items-center justify-center">
          <CheckCircle2Icon className="size-8 text-positive" />
        </div>
        <p className="text-base font-semibold">Payment recorded</p>
      </motion.div>
    </div>
  ) : (
    <div className="px-4 lg:px-5 pb-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <PeriodField periods={periods} />
          <MemberSelector
            name="fromId"
            label="From (payer)"
            members={members}
          />
          <MemberSelector
            name="toId"
            label="To (recipient)"
            members={members}
          />
          {!canRecord && (
            <p role="alert" className="text-xs text-destructive">
              You can only record payments you made or received.
            </p>
          )}
          <AmountField />
          <div className="grid grid-cols-2 gap-3">
            <FormInput name="date" label="Date" type="date" />
            <FormInput name="note" label="Note" placeholder="Optional" />
          </div>
          <Button
            type="submit"
            className="w-full h-11 rounded-[10px]"
            disabled={
              form.formState.isSubmitting ||
              !form.formState.isValid ||
              !canRecord
            }
          >
            {form.formState.isSubmitting ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                Recording...
              </>
            ) : (
              "Record payment"
            )}
          </Button>
        </form>
      </Form>
    </div>
  );

  return (
    <Modal open={open} onClose={handleClose} title="Record a payment">
      {content}
    </Modal>
  );
}

function PeriodField({ periods }: { periods: SettlementPeriod[] }) {
  const { control } = useFormContext<ManualSettlementFormValues>();

  return (
    <FormField
      control={control}
      name="periodId"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Period</FormLabel>
          <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {periods.map((period) => (
              <button
                key={period.id}
                type="button"
                aria-pressed={field.value === period.id}
                onClick={() => field.onChange(period.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs whitespace-nowrap border transition-colors",
                  field.value === period.id
                    ? "bg-primary/10 border-primary/30 text-primary font-medium"
                    : "bg-card border-border/50 text-muted-foreground hover:bg-accent",
                )}
              >
                <CalendarIcon className="size-3" />
                <span>{formatPeriodLabel(period.year, period.month)}</span>
              </button>
            ))}
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function MemberSelector({
  name,
  label,
  members,
}: {
  name: "fromId" | "toId";
  label: string;
  members: SettleMember[];
}) {
  const { control } = useFormContext<ManualSettlementFormValues>();

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {members.map((member) => (
              <button
                key={member.id}
                type="button"
                aria-pressed={field.value === member.id}
                onClick={() => field.onChange(member.id)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-[10px] text-sm whitespace-nowrap border transition-colors",
                  field.value === member.id
                    ? "bg-primary/10 border-primary/30 text-primary font-medium"
                    : "bg-card border-border/50 text-muted-foreground hover:bg-accent",
                )}
              >
                <UserAvatar
                  name={member.name}
                  size="sm"
                  className="size-6 text-[0.625rem]"
                />
                <span>{member.isCurrentUser ? "You" : member.name}</span>
              </button>
            ))}
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function AmountField() {
  const { control } = useFormContext<ManualSettlementFormValues>();
  const { symbol } = useCurrency();
  const [display, setDisplay] = useState("");

  return (
    <FormField
      control={control}
      name="amount"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Amount</FormLabel>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">
              {symbol}
            </span>
            <Input
              type="text"
              inputMode="decimal"
              value={display}
              onChange={(e) => {
                const raw = cleanAmountInput(e.target.value);
                if (raw !== null) {
                  setDisplay(raw);
                  field.onChange(raw === "" ? 0 : parseFloat(raw) || 0);
                }
              }}
              onBlur={() => {
                field.onBlur();
                if (field.value > 0) setDisplay(field.value.toFixed(2));
              }}
              aria-label="Amount"
              placeholder="0.00"
              className="h-11 rounded-[10px] pl-14"
            />
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
