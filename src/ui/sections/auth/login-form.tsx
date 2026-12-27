"use client";

import { Form } from "@/ui/base/form";
import FormInput from "@/ui/shared/inputs/form-input";
import { PasswordInput } from "@/ui/shared/inputs/password-input";
import { LockIcon, MailIcon } from "lucide-react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { Button } from "@/ui/base/button";
import type { LoginSchemaInput } from "@/validation/auth-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@/validation/auth-validation";
import { toast } from "sonner";
import { authService, isEmailNotVerified } from "@/services/auth/auth-service";
import { AuthLayout } from "@/ui/shared/layouts/auth-layout";
import { getErrorMessage } from "@/utils/errors";
import { getJoinPath } from "@/utils/group/join-path";
import { ConfirmEmailNotice } from "./confirm-email-notice";
import { Logger } from "@/lib/logger";
import { Spinner } from "@/ui/base/spinner";

const logger = new Logger("LoginForm");

interface LoginFormProps {
  inviteCode: string | null;
  /** From a link in an email, opened while logged out. */
  groupId: string | null;
}

export function LoginForm({ inviteCode, groupId }: LoginFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");

  const form = useForm<LoginSchemaInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const handleSubmit = async (data: LoginSchemaInput) => {
    setIsLoading(true);

    try {
      await authService.login(data);
      // A full load, so no page kept from before the login is shown
      window.location.assign(
        inviteCode
          ? getJoinPath(inviteCode)
          : groupId
            ? `/open/${encodeURIComponent(groupId)}`
            : "/home",
      );
    } catch (err) {
      if (isEmailNotVerified(err)) {
        try {
          await authService.sendVerificationEmail(data.email, inviteCode);
        } catch (sendError) {
          toast.error(getErrorMessage(sendError));
        }
        setUnverifiedEmail(data.email);
        return;
      }
      if (err instanceof Error) {
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
      const { email } = data;
      logger.error("Failed to login", err as Error, { email });
    } finally {
      setIsLoading(false);
    }
  };

  if (unverifiedEmail) {
    return (
      <ConfirmEmailNotice email={unverifiedEmail} inviteCode={inviteCode} />
    );
  }

  return (
    <AuthLayout
      title="Log in"
      description={
        inviteCode ? "Then you can join the group you were invited to" : undefined
      }
      footerText="Don't have an account?"
      footerLink={inviteCode ? getJoinPath(inviteCode, "/signup") : "/signup"}
      footerLinkText="Sign up"
    >
      <Form {...form}>
        <form
          method="post"
          noValidate
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-5"
        >
          <FormInput
            name="email"
            label="Email"
            placeholder="Email"
            autoComplete="email"
            startContent={
              <MailIcon className="size-4 text-muted-foreground pointer-events-none" />
            }
          />
          <PasswordInput
            name="password"
            label="Password"
            placeholder="Password"
            autoComplete="current-password"
            startContent={
              <LockIcon className="size-4 text-muted-foreground pointer-events-none" />
            }
          />

          <div>
            <Button
              type="submit"
              size="lg"
            className="w-full"
              disabled={isLoading}
            >
              {isLoading ? <Spinner /> : <></>}
              {isLoading ? "Logging in..." : "Log in"}
            </Button>
            <div className="flex justify-center mt-2">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-foreground hover:text-primary transition-colors"
              >
                Forgot password?
              </Link>
            </div>
          </div>
        </form>
      </Form>
    </AuthLayout>
  );
}
