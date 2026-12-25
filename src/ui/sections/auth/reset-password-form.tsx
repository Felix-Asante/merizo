"use client";

import { authService } from "@/services/auth/auth-service";
import { Button } from "@/ui/base/button";
import { Form } from "@/ui/base/form";
import { Spinner } from "@/ui/base/spinner";
import { PasswordInput } from "@/ui/shared/inputs/password-input";
import { getErrorMessage } from "@/utils/errors";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/validation/auth-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const handleSubmit = async ({ password }: ResetPasswordInput) => {
    try {
      await authService.resetPassword(token, password);
      toast.success("Password changed. Log in with your new password.");
      router.push("/login");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const { isSubmitting } = form.formState;

  return (
    <Form {...form}>
      <form
        // Keeps the password out of the URL if submitted before hydration
        method="post"
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-5"
      >
        <PasswordInput
          name="password"
          label="New password"
          autoComplete="new-password"
          description="At least 8 characters, with an uppercase letter, a lowercase letter, a number and one of @ $ ! % * ? &"
        />
        <PasswordInput
          name="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
        />
        <Button
          type="submit"
          className="w-full h-11 text-base font-medium"
          disabled={isSubmitting}
        >
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Saving..." : "Change password"}
        </Button>
      </form>
    </Form>
  );
}
