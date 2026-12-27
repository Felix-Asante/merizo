"use client";

import { getGroupTypeIcon } from "@/config/group-type-icons";
import { useFormContext } from "react-hook-form";
import { ChevronDownIcon } from "lucide-react";
import { FormField, FormItem, FormLabel, FormMessage } from "@/ui/base/form";
import FormInput from "@/ui/shared/inputs/form-input";
import { ChoiceChip } from "@/ui/shared/choice-chip";
import { CurrencyPicker } from "@/ui/shared/currency-picker";
import type { GroupDetailsValues } from "@/validation/group-validation";
import { GROUP_TYPES, CURRENCIES } from "@/config/constants";

export function GroupDetailsSection() {
  return (
    <section className="space-y-6">
      <GroupNameInput />
      <GroupTypeSelector />
      <CurrencySelector />
    </section>
  );
}

export function GroupNameInput() {
  return (
    <FormInput
      name="name"
      label="Group name"
      placeholder="e.g. Trip to Barcelona, Friday dinners"
    />
  );
}

export function GroupTypeSelector() {
  const { watch, setValue } = useFormContext<GroupDetailsValues>();
  const selectedType = watch("type");

  return (
    <div>
      <label className="text-sm font-medium mb-2 block">
        What&apos;s it for?{" "}
        <span className="text-muted-foreground font-normal">(optional)</span>
      </label>
      <div className="flex flex-wrap gap-2">
        {GROUP_TYPES.map((type) => (
          <ChoiceChip
            key={type.value}
            icon={getGroupTypeIcon(type.value)}
            label={type.label}
            isSelected={selectedType === type.value}
            onClick={() =>
              setValue(
                "type",
                selectedType === type.value ? undefined : type.value,
                { shouldDirty: true },
              )
            }
          />
        ))}
      </div>
    </div>
  );
}

export function CurrencySelector() {
  const { control } = useFormContext<GroupDetailsValues>();

  return (
    <FormField
      control={control}
      name="currency"
      render={({ field }) => {
        const selected = CURRENCIES.find((c) => c.code === field.value);
        return (
          <FormItem>
            <FormLabel>Currency</FormLabel>
            <CurrencyPicker value={field.value} onChange={field.onChange}>
              <button
                type="button"
                className="group w-full flex items-center justify-between p-3 rounded-[10px] border border-input hover:bg-accent/50 transition-colors"
              >
                <span className="text-sm font-medium">
                  {selected
                    ? `${selected.name} (${selected.code})`
                    : "Select currency"}
                </span>
                <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
              </button>
            </CurrencyPicker>
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}
