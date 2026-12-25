"use client";
import { Button } from "@/ui/base/button";
import { Form } from "@/ui/base/form";
import FormInput from "@/ui/shared/inputs/form-input";
import { PasswordInput } from "@/ui/shared/inputs/password-input";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  PASSWORD_RULES,
  signupSchema,
  type SignupSchemaInput,
} from "@/validation/auth-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { authService } from "@/services/auth/auth-service";
import { AuthLayout } from "@/ui/shared/layouts/auth-layout";
import { getJoinPath } from "@/utils/group/join-path";
import { ConfirmEmailNotice } from "./confirm-email-notice";
import { Logger } from "@/lib/logger";

const logger = new Logger("SignupForm");

export function SignupForm({ inviteCode }: { inviteCode: string | null }) {
  const [sentTo, setSentTo] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<SignupSchemaInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const handleSubmit = async (data: SignupSchemaInput) => {
    setIsLoading(true);

    try {
      await authService.signup(data, inviteCode);
      setSentTo(data.email);
    } catch (err) {
      if (err instanceof Error) {
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
      const { name, email } = data;
      logger.error("Failed to sign up", err as Error, { name, email });
    } finally {
      setIsLoading(false);
    }
  };

  if (sentTo) {
    return <ConfirmEmailNotice email={sentTo} inviteCode={inviteCode} />;
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Join Merizo to track shared expenses and settle bills with your household"
      footerText="Already have an account?"
      footerLink={inviteCode ? getJoinPath(inviteCode, "/login") : "/login"}
      footerLinkText="Log in"
      contentClassName="max-w-xl"
    >
      <Form {...form}>
        <form
          // Keeps the password out of the URL if submitted before hydration
          method="post"
          onSubmit={form.handleSubmit(handleSubmit)}
          className="gap-5 grid sm:grid-cols-2"
          noValidate
        >
          <FormInput
            name="name"
            label="Name"
            placeholder="Full Name"
            autoComplete="name"
          />
          <FormInput
            name="email"
            label="Email"
            placeholder="Email"
            autoComplete="email"
          />
          <PasswordInput
            name="password"
            description={PASSWORD_RULES}
            label="Password"
            placeholder="Password"
            autoComplete="new-password"
          />
          <PasswordInput
            name="confirmPassword"
            label="Confirm Password"
            placeholder="Confirm Password"
            autoComplete="new-password"
          />

          <div className="sm:col-span-2">
            <Button
              type="submit"
              className="w-full h-11 text-base font-medium"
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="size-4 animate-spin" /> : <></>}
              {isLoading ? "Creating account..." : "Sign up"}
            </Button>
          </div>
        </form>
      </Form>
    </AuthLayout>
  );
}
