"use client";
"use memo";
import { cleanAmountInput } from "@/utils/money";
import { useCurrency } from "@/hooks/use-currency";
import type { ExpenseMember } from "@/types/expenses";
import { Button } from "@/ui/base/button";
import { Input } from "@/ui/base/input";
import { UserAvatar } from "@/ui/shared/avatar";
import { Tab } from "@/ui/shared/tab";
import { cn } from "@/ui/utils";
import {
  calculateSplits,
  getSplitTotal,
  getStartingSplits,
  normalizeSplitsToTotal,
} from "@/utils/expense/split-calculator";
import type { ExpenseFormValues } from "@/validation/expense-validation";
import { AnimatePresence, motion } from "framer-motion";
import { MinusIcon, PlusIcon, SearchIcon } from "lucide-react";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import type { SplitMethod } from "@/types";
import { useCurrentUser } from "@/hooks/api/use-current-user";

const SPLIT_METHOD_OPTIONS: { value: SplitMethod; label: string }[] = [
  { value: "equal", label: "Equal" },
  { value: "exact", label: "Exact" },
  { value: "percentage", label: "Percent" },
  { value: "shares", label: "Shares" },
];

interface SplitMethodSectionProps {
  members: ExpenseMember[];
}

export function SplitMethodSection({ members }: SplitMethodSectionProps) {
  const { watch, setValue, formState } = useFormContext<ExpenseFormValues>();
  const { symbol, format, decimals } = useCurrency(watch("currency"));
  const splitMethod = watch("splitMethod");
  const participantIds = watch("participantIds");
  const amount = watch("amount");
  const customSplits = watch("customSplits");
  const error =
    formState.errors.customSplits?.root?.message ??
    (formState.errors.customSplits?.message as string | undefined);

  const splitTotal = getSplitTotal(participantIds ?? [], customSplits);
  const participants = members.filter((m) => participantIds?.includes(m.id));

  const handleMethodChange = (method: SplitMethod) => {
    setValue("splitMethod", method);
    setValue(
      "customSplits",
      getStartingSplits(
        method,
        amount,
        participants.map((m) => m.id),
        decimals,
      ),
      { shouldValidate: true },
    );
  };

  const updateCustomSplit = (memberId: string, value: number) => {
    setValue("customSplits", { ...customSplits, [memberId]: value }, {
      shouldValidate: true,
    });
  };

  const handleDistribute = () => handleMethodChange(splitMethod);

  return (
    <section>
      <h3 className="text-sm font-medium mb-3">
        Split method
      </h3>

      <Tab
        options={SPLIT_METHOD_OPTIONS}
        value={splitMethod}
        onChange={handleMethodChange}
        layoutId="splitMethodIndicator"
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={splitMethod}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
          className="mt-6"
        >
          {splitMethod === "equal" && (
            <EqualPreview amount={amount} count={participants.length} />
          )}

          {splitMethod === "exact" && (
            <CustomInputs
              participants={participants}
              customSplits={customSplits}
              onUpdate={updateCustomSplit}
              suffix={symbol}
              decimals={decimals}
              total={splitTotal}
              target={amount}
              format={format}
              onDistribute={handleDistribute}
            />
          )}

          {splitMethod === "percentage" && (
            <CustomInputs
              participants={participants}
              customSplits={customSplits}
              onUpdate={updateCustomSplit}
              suffix="%"
              decimals={2}
              total={splitTotal}
              target={100}
              format={(value) => `${parseFloat(value.toFixed(2))}%`}
              onDistribute={handleDistribute}
            />
          )}

          {splitMethod === "shares" && (
            <ShareInputs
              participants={participants}
              customSplits={customSplits}
              onUpdate={updateCustomSplit}
              amount={amount}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {error && <p className="text-sm text-destructive mt-3">{error}</p>}
    </section>
  );
}

function EqualPreview({ amount, count }: { amount: number; count: number }) {
  const { watch } = useFormContext<ExpenseFormValues>();
  const { format, decimals } = useCurrency(watch("currency"));
  if (count === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-2">
        Select participants to see the split
      </p>
    );
  }

  const share = amount / count;

  return (
    <div className="text-center py-2">
      <p className="text-2xl font-semibold">{format(Number(share.toFixed(decimals)))}</p>
      <p className="text-sm text-muted-foreground mt-1">
        per person &middot; {count} {count === 1 ? "person" : "people"}
      </p>
    </div>
  );
}

function ShareInputs({
  participants,
  customSplits,
  onUpdate,
  amount,
}: {
  participants: ExpenseMember[];
  customSplits: Record<string, number>;
  onUpdate: (id: string, value: number) => void;
  amount: number;
}) {
  const { currentUser } = useCurrentUser();
  const { watch } = useFormContext<ExpenseFormValues>();
  const { format, decimals } = useCurrency(watch("currency"));
  const amounts = new Map(
    normalizeSplitsToTotal(
      calculateSplits(
        amount,
        participants.map((m) => m.id),
        "shares",
        customSplits,
      ),
      amount,
      decimals,
    ).map((s) => [s.memberId, s.amount]),
  );

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground text-pretty">
        Someone with 2 shares pays twice as much as someone with 1. Good for
        couples, or people who stayed longer.
      </p>
      <ul className="max-h-[26rem] overflow-y-auto space-y-3 -m-1 p-1">
        {participants.map((member) => {
          const shares = customSplits[member.id] ?? 0;
          return (
            <li
              key={member.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-2"
            >
              <UserAvatar name={member.name} size="sm" />
              <div className="flex-1 min-w-28">
                <p className="text-sm font-medium break-words">
                  {member.userId === currentUser?.id ? "You" : member.name}
                </p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {format(amounts.get(member.id) ?? 0)}
                </p>
              </div>
              <div className="ml-auto flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`One share less for ${member.name}`}
                  disabled={shares < 1}
                  onClick={() => onUpdate(member.id, shares - 1)}
                >
                  <MinusIcon className="size-4" />
                </Button>
                <SplitInput
                  label={`Shares for ${member.name}`}
                  value={shares}
                  decimals={0}
                  onChange={(value) => onUpdate(member.id, value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`One share more for ${member.name}`}
                  onClick={() => onUpdate(member.id, shares + 1)}
                >
                  <PlusIcon className="size-4" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface CustomInputsProps {
  participants: ExpenseMember[];
  customSplits: Record<string, number>;
  onUpdate: (id: string, value: number) => void;
  suffix: string;
  decimals: number;
  total: number;
  target: number;
  format: (value: number) => string;
  onDistribute: () => void;
}
function CustomInputs(props: CustomInputsProps) {
  const {
    participants,
    customSplits,
    onUpdate,
    suffix,
    decimals,
    total,
    target,
    format,
    onDistribute,
  } = props;
  const { currentUser } = useCurrentUser();

  const [search, setSearch] = useState("");
  const left = target - total;
  const isBalanced = Math.abs(left) < 0.005;
  const showSearch = participants.length > 6;

  const filtered = participants.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onDistribute}
          className="text-sm text-primary font-medium hover:underline"
        >
          Distribute evenly
        </button>
        <span
          className={cn(
            "text-sm font-medium",
            isBalanced ? "text-positive" : "text-destructive",
          )}
        >
          {isBalanced
            ? "Adds up"
            : left > 0
              ? `${format(left)} left`
              : `${format(-left)} too much`}
        </span>
      </div>

      {showSearch && (
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter members..."
            className="h-8 rounded-lg pl-8 text-xs"
          />
        </div>
      )}

      <div className="max-h-[26rem] overflow-y-auto space-y-3 -m-1 p-1">
        {filtered.map((member) => (
          <div key={member.id} className="flex items-center gap-3">
            <UserAvatar name={member.name} />
            <span className="flex-1 text-sm font-medium truncate">
              {member.userId === currentUser?.id ? "You" : member.name}
            </span>
            <SplitInput
              label={member.name}
              value={customSplits[member.id] ?? 0}
              suffix={suffix}
              decimals={decimals}
              onChange={(value) => onUpdate(member.id, value)}
            />
          </div>
        ))}
        {filtered.length === 0 && search && (
          <p className="text-xs text-muted-foreground text-center py-3">
            No match
          </p>
        )}
      </div>
    </div>
  );
}

function SplitInput({
  label,
  value,
  suffix,
  decimals,
  onChange,
}: {
  label: string;
  value: number;
  /** Without one, the field is small and centered. */
  suffix?: string;
  decimals: number;
  onChange: (value: number) => void;
}) {
  const [text, setText] = useState(String(value));
  // Keep what was typed ("12.") until the value is changed from outside
  const shown = (parseFloat(text) || 0) === value ? text : String(value);

  return (
    <div className={cn("relative shrink-0", suffix ? "w-36" : "w-11")}>
      <Input
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={shown}
        onChange={(e) => {
          const raw = cleanAmountInput(e.target.value, decimals);
          if (raw !== null) {
            setText(raw);
            onChange(parseFloat(raw) || 0);
          }
        }}
        className={cn(
          "tabular-nums",
          suffix ? "h-11 pr-12 text-right" : "h-9 px-1 text-center",
        )}
      />
      {suffix && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          {suffix}
        </span>
      )}
    </div>
  );
}
