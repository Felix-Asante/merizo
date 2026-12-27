import { getCurrentUser } from "@/lib/auth/server";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { membershipRepo } from "@/lib/db/pg/drizzle/membership-repo";
import { checkLimit } from "@/services/auth/rate-limit";
import { resolveInvite } from "@/services/groups/resolve-invite";
import { JoinGroup } from "@/ui/sections/join-group";
import { UserError } from "@/utils/errors/user-error";
import { getJoinPath } from "@/utils/group/join-path";
import { redirect } from "next/navigation";

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const { code } = await searchParams;
  if (typeof code !== "string" || !code.trim()) redirect("/home");

  const user = await getCurrentUser();
  if (!user) redirect(getJoinPath(code, "/login"));

  // Before looking it up, so this page can't be used to guess codes
  try {
    await checkLimit("group-code", user.id);
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
    return (
      <JoinGroup code={code} group={null} status="limited" email={user.email} />
    );
  }

  const invite = await resolveInvite(groupRepo, membershipRepo, code);
  if (!invite) return (
      <JoinGroup
        code={code}
        group={null}
        status="invalid"
        email={user.email}
      />
    );

  const { group, personalInviteId } = invite;
  const [member, request] = await Promise.all([
    groupRepo.getActiveMember(group.id, user.id),
    membershipRepo.getJoinRequest(group.id, user.id),
  ]);

  return (
    <JoinGroup
      code={code}
      email={user.email}
      group={{ id: group.id, name: group.name }}
      status={
        member
          ? "member"
          : personalInviteId
            ? "invited"
            : request?.status === "pending"
              ? "requested"
              : "new"
      }
    />
  );
}
