"use client";

import { getCategoryIcon } from "@/config/category-icons";
import { CATEGORIES } from "@/config/constants";
import { ChoiceChip } from "@/ui/shared/choice-chip";
import { cleanAmountInput } from "@/utils/money";
import { useCurrency } from "@/hooks/use-currency";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { FormField, FormItem, FormMessage } from "@/ui/base/form";
import FormInput from "@/ui/shared/inputs/form-input";
import type { ExpenseFormValues } from "@/validation/expense-validation";

export function ExpenseInfoSection() {
  return (
    <section className="space-y-8">
      <AmountInput />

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

function AmountInput() {
  const { control, getValues } = useFormContext<ExpenseFormValues>();
  const { symbol, decimals } = useCurrency();
  const [display, setDisplay] = useState(() =>
    getValues("amount") > 0 ? String(getValues("amount")) : "",
  );

  return (
    <FormField
      control={control}
      name="amount"
      render={({ field }) => (
        <FormItem>
          <div className="flex items-baseline gap-3 rounded-2xl bg-card px-6 py-8 focus-within:ring-2 focus-within:ring-ring/60">
            <span className="text-2xl font-medium text-muted-foreground">
              {symbol}
            </span>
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
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
