import { LoginForm } from "@/ui/sections/auth/login-form";
import { AuthLayout } from "@/ui/shared/layouts/auth-layout";
import { getJoinPath } from "@/utils/group/join-path";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const { code } = await searchParams;
  const inviteCode = typeof code === "string" ? code : null;

  return (
    <AuthLayout
      title="Welcome back"
      description="Enter your credentials to continue to your account"
      footerText="Don't have an account?"
      footerLink={inviteCode ? getJoinPath(inviteCode, "/signup") : "/signup"}
      footerLinkText="Sign up"
    >
      <LoginForm redirectTo={inviteCode ? getJoinPath(inviteCode) : "/"} />
    </AuthLayout>
  );
}
