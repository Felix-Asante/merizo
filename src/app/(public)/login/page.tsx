import { LoginForm } from "@/ui/sections/auth/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const { code } = await searchParams;

  return <LoginForm inviteCode={typeof code === "string" ? code : null} />;
}
