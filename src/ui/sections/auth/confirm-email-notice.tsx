"use client";

import { authService } from "@/services/auth/auth-service";
import { Button } from "@/ui/base/button";
import { AuthLayout } from "@/ui/shared/layouts/auth-layout";
import { getErrorMessage } from "@/utils/errors";
import { getJoinPath } from "@/utils/group/join-path";
import { useTransition } from "react";
import { toast } from "sonner";

interface ConfirmEmailNoticeProps {
  email: string;
  inviteCode: string | null;
}

export function ConfirmEmailNotice({
  email,
  inviteCode,
}: ConfirmEmailNoticeProps) {
  const [isPending, startTransition] = useTransition();

  const handleResend = () => {
    startTransition(async () => {
      try {
        await authService.sendVerificationEmail(email, inviteCode);
        toast.success("Email sent");
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    });
  };

  return (
    <AuthLayout
      title="Confirm your email"
      description={`We sent a link to ${email}. Open it to start using your account.`}
      footerText="Already confirmed?"
      footerLink={inviteCode ? getJoinPath(inviteCode, "/login") : "/login"}
      footerLinkText="Log in"
    >
      <div className="space-y-5">
        <p role="status" className="text-sm leading-relaxed">
          The link works for 1 hour. Check your spam folder if you don&apos;t
          see it.
        </p>
        <Button
          variant="outline"
          className="w-full h-11"
          disabled={isPending}
          onClick={handleResend}
        >
          {isPending ? "Sending..." : "Send it again"}
        </Button>
      </div>
    </AuthLayout>
  );
}
