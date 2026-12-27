import { INVITE_METADATA } from "@/config/app-config";
import { LoginForm } from "@/ui/sections/auth/login-form";
import type { Metadata } from "next";

/** Chat apps that open an invite link end up here. */
export async function generateMetadata({
  searchParams,
}: PageProps<"/login">): Promise<Metadata> {
  return (await searchParams).code ? INVITE_METADATA : {};
}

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
