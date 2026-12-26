import type { GroupRepo } from "@/lib/db/pg/drizzle/group-repo";
import type { MembershipRepo } from "@/lib/db/pg/drizzle/membership-repo";
import { isGroupAdmin } from "@/utils/group/permissions";
import { hashInviteToken } from "./invite-token";

/**
 * Finds the group behind a join link. The code is either the group's own, or the
 * token of a personal invite, which lets its holder in without approval.
 */
export async function resolveInvite(
  groups: GroupRepo,
  memberships: MembershipRepo,
  code: string,
  lock = false,
) {
  const text = code.trim();
  const shared = await groups.getGroupByInviteCode(text.toUpperCase());
  if (shared) {
    return { group: shared, personalInviteId: null, guestId: null };
  }

  const invite = await memberships.getPersonalInvite(
    hashInviteToken(text),
    lock,
  );
  if (!invite) return null;
  const group = await groups.getById(invite.organizationId);
  if (!group) return null;
  const inviter = await groups.getActiveMember(group.id, invite.inviterId);
  return {
    group,
    // Falls back to a request if the inviter is no longer an admin
    personalInviteId:
      inviter && isGroupAdmin(inviter.role) ? invite.id : null,
    guestId: invite.guestId,
  };
}
