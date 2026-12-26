"use client";
import { Button } from "@/ui/base/button";
import { Form } from "@/ui/base/form";
import FormInput from "@/ui/shared/inputs/form-input";
import { PasswordInput } from "@/ui/shared/inputs/password-input";
import { Loader2 } from "lucide-react";
import Link from "next/link";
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
const LINK = "text-foreground underline underline-offset-4";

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
      title="Create an account"
      description={
        inviteCode
          ? "Then you can join the group you were invited to"
          : "Free for you and everyone you share costs with"
      }
      footerText="Already have an account?"
      footerLink={inviteCode ? getJoinPath(inviteCode, "/login") : "/login"}
      footerLinkText="Log in"
    >
      <Form {...form}>
        <form
          // Keeps the password out of the URL if submitted before hydration
          method="post"
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-5"
          noValidate
        >
          <FormInput
            name="name"
            label="Name"
            placeholder="Your name"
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
            label="Confirm password"
            placeholder="Confirm password"
            autoComplete="new-password"
          />

          <div>
            <Button
              type="submit"
              size="lg"
            className="w-full"
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="size-4 animate-spin" /> : <></>}
              {isLoading ? "Creating account..." : "Sign up"}
            </Button>
            <p className="mt-4 text-sm text-muted-foreground text-pretty">
              By signing up you agree to the{" "}
              <Link href="/terms" target="_blank" className={LINK}>
                terms
              </Link>
              . The{" "}
              <Link href="/privacy" target="_blank" className={LINK}>
                privacy policy
              </Link>{" "}
              says what Merizo stores.
            </p>
          </div>
        </form>
      </Form>
    </AuthLayout>
  );
}
