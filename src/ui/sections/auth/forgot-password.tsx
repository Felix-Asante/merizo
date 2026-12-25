"use client";

import { authService } from "@/services/auth/auth-service";
import { Button } from "@/ui/base/button";
import { Form } from "@/ui/base/form";
import { Spinner } from "@/ui/base/spinner";
import FormInput from "@/ui/shared/inputs/form-input";
import { AuthLayout } from "@/ui/shared/layouts/auth-layout";
import { getErrorMessage } from "@/utils/errors";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/validation/auth-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailIcon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

const FOOTER = {
  footerText: "Remembered it?",
  footerLink: "/login",
  footerLinkText: "Log in",
};

export function ForgotPassword() {
  const [sentTo, setSentTo] = useState("");
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const handleSubmit = async ({ email }: ForgotPasswordInput) => {
    try {
      await authService.requestPasswordReset(email);
      setSentTo(email);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (sentTo) {
    return (
      <AuthLayout
        {...FOOTER}
        title="Check your email"
        description={`If an account exists for ${sentTo}, a reset link is on its way.`}
      >
        <div className="space-y-5">
          <p role="status" className="text-sm leading-relaxed">
            The link works for 1 hour. Check your spam folder if you don&apos;t
            see it.
          </p>
          <Button
            variant="outline"
            className="w-full h-11"
            onClick={() => setSentTo("")}
          >
            Try another email
          </Button>
        </div>
      </AuthLayout>
    );
  }

  const { isSubmitting } = form.formState;

  return (
    <AuthLayout
      {...FOOTER}
      title="Forgot your password?"
      description="Enter your email and we'll send you a link to choose a new one"
    >
      <Form {...form}>
        <form
          method="post"
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-5"
          noValidate
        >
          <FormInput
            name="email"
            label="Email"
            type="email"
            placeholder="Email"
            autoComplete="email"
            startContent={
              <MailIcon className="size-4 text-muted-foreground pointer-events-none" />
            }
          />
          <Button
            type="submit"
            className="w-full h-11 text-base font-medium"
            disabled={isSubmitting}
          >
            {isSubmitting && <Spinner />}
            {isSubmitting ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  );
}
