"use client";

import { Tab } from "@/ui/shared/tab";
import { formatDate } from "@/utils/activity-log";
import { getToday } from "@/utils/date";
import { getNextDate, type RepeatFrequency } from "@/utils/expense/recurrence";
import type { ExpenseFormValues } from "@/validation/expense-validation";
import { useFormContext } from "react-hook-form";

const OPTIONS: { value: RepeatFrequency | "never"; label: string }[] = [
  { value: "never", label: "Never" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export function RepeatSection() {
  const { watch, setValue } = useFormContext<ExpenseFormValues>();
  const [repeat, date] = watch(["repeat", "date"]);
  const today = getToday();

  return (
    <section>
      <h2 className="text-sm font-medium mb-3">Repeat</h2>
      <Tab
        options={OPTIONS}
        value={repeat ?? "never"}
        onChange={(value) =>
          setValue("repeat", value === "never" ? null : value)
        }
        layoutId="repeatIndicator"
      />
      {repeat && date && (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          Added again by itself on{" "}
          {formatDate(getNextDate(date, repeat, date > today ? date : today))},
          and so on until you stop it
        </p>
      )}
    </section>
  );
}
