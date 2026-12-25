import { getCurrentUser } from "@/lib/auth/server";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { JoinGroup } from "@/ui/sections/join-group";
import { getJoinPath } from "@/utils/group/join-path";
import { redirect } from "next/navigation";

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const { code } = await searchParams;
  if (typeof code !== "string" || !code) redirect("/");

  const user = await getCurrentUser();
  if (!user) redirect(getJoinPath(code, "/login"));

  const group = await groupRepo.getGroupByInviteCode(code.trim().toUpperCase());
  const member = group && (await groupRepo.getActiveMember(group.id, user.id));

  return (
    <JoinGroup
      code={code}
      group={group ? { id: group.id, name: group.name } : null}
      isMember={!!member}
    />
  );
}
