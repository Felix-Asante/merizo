import { CATEGORIES, CURRENCIES } from "@/config/constants";
import { REPEAT_FREQUENCIES } from "@/utils/expense/recurrence";
import { z } from "zod";
import { INPUT_REQUIRED_INVALID_ERROR_MESSAGE } from "./validation-helpers";

const MAX_SHARES = 1000;

export const expenseSchema = z
  .object({
    title: z
      .string(INPUT_REQUIRED_INVALID_ERROR_MESSAGE)
      .trim()
      .min(1, "Title is required"),
    amount: z
      .number(INPUT_REQUIRED_INVALID_ERROR_MESSAGE)
      .positive("Amount must be greater than 0")
      .multipleOf(0.01, "Use at most 2 decimals"),
    currency: z
      .string()
      .refine((code) => CURRENCIES.some((c) => c.code === code))
      .nullish(),
    exchangeRate: z
      .number()
      .positive("Enter the exchange rate")
      .max(1_000_000, "This rate is too high")
      .nullish(),
    date: z.iso.date("Date is required"),
    note: z.string().optional(),
    paidById: z
      .string(INPUT_REQUIRED_INVALID_ERROR_MESSAGE)
      .min(1, "Select who paid"),
    participantIds: z
      .array(z.string(INPUT_REQUIRED_INVALID_ERROR_MESSAGE))
      .min(1, "Select at least one participant")
      .refine((ids) => new Set(ids).size === ids.length, "Duplicate participant"),
    splitMethod: z.enum(["equal", "exact", "percentage", "shares"]),
    customSplits: z.record(z.string(), z.number().min(0)),
    repeat: z.enum(REPEAT_FREQUENCIES).nullish(),
    category: z.enum(
      CATEGORIES.map((c) => c.value),
      "Choose a category",
    ),
  })
  .superRefine((data, ctx) => {
    if (data.currency && !data.exchangeRate) {
      ctx.addIssue({
        code: "custom",
        message: "Enter the exchange rate",
        path: ["exchangeRate"],
      });
    }

    if (data.splitMethod === "exact") {
      const sum = data.participantIds.reduce(
        (acc, id) => acc + (data.customSplits[id] ?? 0),
        0,
      );
      if (Math.abs(sum - data.amount) > 0.01) {
        ctx.addIssue({
          code: "custom",
          message: `Amounts must total ${data.amount.toFixed(2)} (currently ${sum.toFixed(2)})`,
          path: ["customSplits"],
        });
      }
    }

    if (data.splitMethod === "percentage") {
      const sum = data.participantIds.reduce(
        (acc, id) => acc + (data.customSplits[id] ?? 0),
        0,
      );
      if (Math.abs(sum - 100) > 0.01) {
        ctx.addIssue({
          code: "custom",
          message: `Must total 100% (currently ${sum.toFixed(1)}%)`,
          path: ["customSplits"],
        });
      }
    }

    if (data.splitMethod === "shares") {
      const shares = data.participantIds.map((id) => data.customSplits[id] ?? 0);
      const message = !shares.every((n) => Number.isInteger(n) && n <= MAX_SHARES)
        ? `Use whole numbers up to ${MAX_SHARES}`
        : !shares.some((n) => n > 0)
          ? "Give at least one person a share"
          : null;
      if (message) {
        ctx.addIssue({ code: "custom", message, path: ["customSplits"] });
      }
    }
  });

export type ExpenseFormValues = z.infer<typeof expenseSchema>;
