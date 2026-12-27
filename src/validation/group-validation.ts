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

export type GroupDetailsValues = z.infer<typeof createGroupSchema>;

export const guestNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a name")
  .max(50, "Name is too long");

export const MAX_INVITE_EMAILS = 20;

const inviteEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Invalid email"));

export const inviteEmailsSchema = z
  .array(inviteEmail)
  .min(1)
  .max(MAX_INVITE_EMAILS);

export const createGroupFormSchema = createGroupSchema.extend({
  memberEmails: z.array(inviteEmail).max(MAX_INVITE_EMAILS),
});

export type CreateGroupFormValues = z.infer<typeof createGroupFormSchema>;
