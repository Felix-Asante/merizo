"use client";

import { changePassword } from "@/services/auth/account-actions";
import { authService } from "@/services/auth/auth-service";
import { Button } from "@/ui/base/button";
import { Form } from "@/ui/base/form";
import { PasswordInput } from "@/ui/shared/inputs/password-input";
import { getErrorMessage } from "@/utils/errors";
import {
  changePasswordSchema,
  PASSWORD_RULES,
  type ChangePasswordInput,
} from "@/validation/auth-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

export function ChangePasswordForm({ email }: { email: string }) {
  const [isSendingLink, startSendingLink] = useTransition();
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });

  const handleSubmit = async (values: ChangePasswordInput) => {
    try {
      const { error } = await changePassword(values);
      if (error) {
        toast.error(error);
        return;
      }
      form.reset();
      toast.success("Password changed. Your other devices were logged out.");
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  const handleForgot = () => {
    startSendingLink(async () => {
      try {
        await authService.requestPasswordReset(email);
        toast.success(`We sent a reset link to ${email}`);
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    });
  };

  return (
    <Form {...form}>
      <form
        // Keeps the password out of the URL if submitted before hydration
        method="post"
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-4"
      >
        <div>
          <PasswordInput
            name="currentPassword"
            label="Current password"
            autoComplete="current-password"
          />
          <button
            type="button"
            disabled={isSendingLink}
            onClick={handleForgot}
            className="mt-2 text-xs font-medium text-primary hover:underline disabled:opacity-50"
          >
            Forgot your current password?
          </button>
        </div>
        <PasswordInput
          name="password"
          label="New password"
          autoComplete="new-password"
          description={PASSWORD_RULES}
        />
        <PasswordInput
          name="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving..." : "Change password"}
        </Button>
      </form>
    </Form>
  );
}
