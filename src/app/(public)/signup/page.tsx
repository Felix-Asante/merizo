import { SignupForm } from "@/ui/sections/auth/signup-form";
import { AuthLayout } from "@/ui/shared/layouts/auth-layout";
import { getJoinPath } from "@/utils/group/join-path";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const { code } = await searchParams;
  const inviteCode = typeof code === "string" ? code : null;

  return (
    <AuthLayout
      title="Create your account"
      description="Join Merizo to track shared expenses and settle bills with your household"
      footerText="Already have an account?"
      footerLink={inviteCode ? getJoinPath(inviteCode, "/login") : "/login"}
      footerLinkText="Log in"
      contentClassName="max-w-xl"
    >
      <SignupForm redirectTo={inviteCode ? getJoinPath(inviteCode) : "/"} />
    </AuthLayout>
  );
}
