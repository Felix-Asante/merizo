import { z } from "zod";
import {
  INPUT_REQUIRED_INVALID_ERROR_MESSAGE,
  REGEX_PATTERNS,
} from "./validation-helpers";

export const PASSWORD_RULES =
  "At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol";

const emailField = z.email(INPUT_REQUIRED_INVALID_ERROR_MESSAGE).trim();
const requiredText = z
  .string(INPUT_REQUIRED_INVALID_ERROR_MESSAGE)
  .min(1, "This field is required");
const nameField = z
  .string(INPUT_REQUIRED_INVALID_ERROR_MESSAGE)
  .trim()
  .min(2, "Use at least 2 letters")
  .max(50, "Use at most 50 letters")
  .regex(REGEX_PATTERNS.Names, "Use only letters, spaces, apostrophes and hyphens");
const newPasswordFields = {
  password: z
    .string(INPUT_REQUIRED_INVALID_ERROR_MESSAGE)
    .regex(REGEX_PATTERNS.Password, "Password doesn't meet the rules"),
  confirmPassword: requiredText,
};

const passwordsMatch = (data: { password: string; confirmPassword: string }) =>
  data.password === data.confirmPassword;
const mismatch = {
  message: "Passwords do not match",
  path: ["confirmPassword"],
};

export const loginSchema = z.object({
  email: emailField,
  password: requiredText,
});

export const signupSchema = z
  .object({ name: nameField, email: emailField, ...newPasswordFields })
  .refine(passwordsMatch, mismatch);

export const forgotPasswordSchema = z.object({ email: emailField });

export const resetPasswordSchema = z
  .object(newPasswordFields)
  .refine(passwordsMatch, mismatch);

export const profileNameSchema = z.object({ name: nameField });

export const changePasswordSchema = z
  .object({ currentPassword: requiredText, ...newPasswordFields })
  .refine(passwordsMatch, mismatch);

export type ProfileNameInput = z.infer<typeof profileNameSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type LoginSchemaInput = z.infer<typeof loginSchema>;
export type SignupSchemaInput = z.infer<typeof signupSchema>;

export const emailPreferencesSchema = z.object({
  emailPayments: z.boolean(),
  emailSummary: z.boolean(),
});
