"use client";

import { getCategoryIcon } from "@/config/category-icons";
import { CATEGORIES } from "@/config/constants";
import { ChoiceChip } from "@/ui/shared/choice-chip";
import { CurrencyPicker } from "@/ui/shared/currency-picker";
import {
  distributeEvenly,
  getGroupAmounts,
} from "@/utils/expense/split-calculator";
import { cleanAmountInput, getCurrencyDecimals } from "@/utils/money";
import { Input } from "@/ui/base/input";
import { ChevronDownIcon } from "lucide-react";
import { useCurrency } from "@/hooks/use-currency";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { FormField, FormItem, FormMessage } from "@/ui/base/form";
import FormInput from "@/ui/shared/inputs/form-input";
import type { ExpenseFormValues } from "@/validation/expense-validation";

// Some currencies are worth very little, like 1 JPY in EUR
const RATE_DECIMALS = 6;

export function ExpenseInfoSection({
  rates,
}: {
  rates: Record<string, number>;
}) {
  return (
    <section className="space-y-8">
      <AmountInput rates={rates} />

      <FormInput
        name="title"
        label="Title"
        placeholder="What was this expense for?"
      />

      <CategorySelector />
    </section>
  );
}

function CategorySelector() {
  const { watch, setValue } = useFormContext<ExpenseFormValues>();
  const selected = watch("category");

  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium mb-3">
        Category
      </legend>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(({ value, label }) => (
          <ChoiceChip
            key={value}
            icon={getCategoryIcon(value)}
            label={label}
            isSelected={selected === value}
            onClick={() =>
              setValue("category", value, { shouldValidate: true })
            }
          />
        ))}
      </div>
    </fieldset>
  );
}

function AmountInput({ rates }: { rates: Record<string, number> }) {
  const { control, getValues, setValue, watch } =
    useFormContext<ExpenseFormValues>();
  const currency = watch("currency");
  const group = useCurrency();
  const { code, symbol, decimals } = useCurrency(currency);
  const [display, setDisplay] = useState(() =>
    getValues("amount") > 0 ? String(getValues("amount")) : "",
  );

  const handleCurrencyChange = (next: string) => {
    if (next === code) return;
    const isForeign = next !== group.code;
    setValue("currency", isForeign ? next : null);

    if (getCurrencyDecimals(next) === 0) {
      const { amount, splitMethod, participantIds } = getValues();
      const rounded = Math.round(amount);
      setDisplay(rounded > 0 ? String(rounded) : "");
      setValue("amount", rounded);
      if (splitMethod === "exact") {
        setValue("customSplits", distributeEvenly(rounded, participantIds, 0));
      }
    }
    setValue("exchangeRate", isForeign ? (rates[next] ?? null) : null, {
      shouldValidate: true,
    });
  };

  return (
    <div className="rounded-2xl bg-card">
      <FormField
        control={control}
        name="amount"
        render={({ field }) => (
          <FormItem>
            <div className="flex items-center gap-3 rounded-2xl px-6 py-8 focus-within:ring-2 focus-within:ring-ring/60">
              <CurrencyPicker value={code} onChange={handleCurrencyChange}>
                <button
                  type="button"
                  aria-label={`Currency: ${code ?? "loading"}`}
                  disabled={!group.code}
                  className="flex items-center gap-1 -ml-2 rounded-[10px] px-2 py-1 text-2xl font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                >
                  {symbol}
                  <ChevronDownIcon className="size-4" />
                </button>
              </CurrencyPicker>
              <input
                type="text"
                inputMode="decimal"
                value={display}
                onChange={(e) => {
                  const raw = cleanAmountInput(e.target.value, decimals);
                  if (raw !== null) {
                    setDisplay(raw);
                    const parsed = parseFloat(raw);
                    field.onChange(isNaN(parsed) ? 0 : parsed);
                  }
                }}
                onBlur={() => {
                  field.onBlur();
                  if (field.value > 0) {
                    setDisplay(field.value.toFixed(decimals));
                  }
                }}
                aria-label="Amount"
                placeholder={(0).toFixed(decimals)}
                className="text-5xl font-semibold tracking-tight tabular-nums bg-transparent outline-none w-full min-w-0 placeholder:text-muted-foreground/40"
              />
            </div>
            <FormMessage className="px-6 pb-4" />
          </FormItem>
        )}
      />
      {currency && <RateInput key={currency} currency={currency} />}
    </div>
  );
}

/** What the other currency is worth in the group's. */
function RateInput({ currency }: { currency: string }) {
  const { control, getValues, watch } = useFormContext<ExpenseFormValues>();
  const group = useCurrency();
  const [display, setDisplay] = useState(() =>
    String(getValues("exchangeRate") ?? ""),
  );
  const { amount } = getGroupAmounts(
    {
      amount: watch("amount"),
      exchangeRate: watch("exchangeRate"),
      participantIds: [],
      splitMethod: "equal",
      customSplits: {},
    },
    group.decimals,
  );

  return (
    <FormField
      control={control}
      name="exchangeRate"
      render={({ field }) => (
        <FormItem className="border-t px-6 py-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="flex items-center gap-2 text-sm">
              1 {currency} =
              <Input
                type="text"
                inputMode="decimal"
                aria-label={`Exchange rate: 1 ${currency} in ${group.code}`}
                placeholder="0.00"
                value={display}
                onChange={(e) => {
                  const raw = cleanAmountInput(e.target.value, RATE_DECIMALS);
                  if (raw !== null) {
                    setDisplay(raw);
                    field.onChange(parseFloat(raw) || null);
                  }
                }}
                onBlur={field.onBlur}
                className="w-28 h-10 text-right tabular-nums"
              />
              {group.code}
            </label>
            {!!field.value && amount > 0 && (
              <p className="ml-auto text-sm font-medium tabular-nums">
                {group.format(amount)}
              </p>
            )}
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
