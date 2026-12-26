import { LoginForm } from "@/ui/sections/auth/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string | string[];
    group?: string | string[];
  }>;
}) {
  const { code, group } = await searchParams;

  return (
    <LoginForm
      inviteCode={typeof code === "string" ? code : null}
      groupId={typeof group === "string" ? group : null}
    />
  );
}
