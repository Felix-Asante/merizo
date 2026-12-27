import { isAuthenticated } from "@/lib/auth/server";
import { buttonVariants } from "@/ui/base/button";
import { AuthLayout } from "@/ui/shared/layouts/auth-layout";
import { getJoinPath } from "@/utils/group/join-path";
import Link from "next/link";
import { redirect } from "next/navigation";

/** Where the link in the confirmation email ends up. */
export default async function EmailVerifiedPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string | string[];
    error?: string | string[];
  }>;
}) {
  const { code, error } = await searchParams;
  const inviteCode = typeof code === "string" ? code : null;

  if (!error && (await isAuthenticated())) {
    redirect(inviteCode ? getJoinPath(inviteCode) : "/home");
  }

  return (
    <AuthLayout
      title={error ? "This link doesn't work" : "Email confirmed"}
      description={
        error
          ? "It may have expired. Log in and we'll send you a new one."
          : "You can now log in to your account."
      }
      footerText="Don't have an account?"
      footerLink={inviteCode ? getJoinPath(inviteCode, "/signup") : "/signup"}
      footerLinkText="Sign up"
    >
      <Link
        href={inviteCode ? getJoinPath(inviteCode, "/login") : "/login"}
        className={buttonVariants({ className: "w-full h-11" })}
      >
        Log in
      </Link>
    </AuthLayout>
  );
}
