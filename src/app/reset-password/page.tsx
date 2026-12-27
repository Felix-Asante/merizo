import { buttonVariants } from "@/ui/base/button";
import { ResetPasswordForm } from "@/ui/sections/auth/reset-password-form";
import { AuthLayout } from "@/ui/shared/layouts/auth-layout";
import Link from "next/link";

// Outside (public), so the emailed link also works while signed in
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const isValid = typeof token === "string" && token !== "";

  return (
    <AuthLayout
      title={isValid ? "Choose a new password" : "This link doesn't work"}
      description={
        isValid
          ? "You'll be logged out on all your devices"
          : "Reset links work once and expire after 1 hour. Request a new one to continue."
      }
      footerText="Remembered it?"
      footerLink="/login"
      footerLinkText="Log in"
    >
      {isValid ? (
        <ResetPasswordForm token={token} />
      ) : (
        <Link
          href="/forgot-password"
          className={buttonVariants({ className: "w-full h-11" })}
        >
          Request a new link
        </Link>
      )}
    </AuthLayout>
  );
}
