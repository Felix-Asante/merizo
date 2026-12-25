import { CURRENCIES } from "@/config/constants";
import { z } from "zod";

export const createGroupSchema = z.object({
  name: z
    .string("Name is required")
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name is too long"),
  type: z.string().optional(),
  currency: z
    .string("currency is required")
    .refine((code) => CURRENCIES.some((c) => c.code === code), "Select a currency"),
});

export type CreateGroupFormValues = z.infer<typeof createGroupSchema>;
