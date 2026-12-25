import { SignupForm } from "@/ui/sections/auth/signup-form";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const { code } = await searchParams;

  return <SignupForm inviteCode={typeof code === "string" ? code : null} />;
}
