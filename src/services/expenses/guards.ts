import type { ActivityLogRepo } from "@/lib/db/pg/drizzle/activity-log-repo";
import type { GroupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { UserError } from "@/utils/errors/user-error";

/**
 * Throws unless the user is an active member and every given member belongs to
 * the group. Returns the user's own membership.
 */
export async function assertGroupMembers(
  groupRepo: GroupRepo,
  groupId: string,
  userId: string,
  memberIds: string[] = [],
  /** People who left may still be paid back, or stay on an old expense. */
  allowLeft: (memberId: string) => boolean = () => false,
) {
  const members = await groupRepo.getGroupMembers(groupId);
  const me = members.find((m) => m.userId === userId && !m.leftAt);
  if (!me) throw new UserError("You are not a member of this group.");

  const allowed = new Set(
    members.filter((m) => !m.leftAt || allowLeft(m.id)).map((m) => m.id),
  );
  if (!memberIds.every((id) => allowed.has(id))) {
    throw new UserError("Not everyone selected is a member of this group.");
  }
  return me;
}

export const isGroupAdmin = (role: string) =>
  role.split(",").some((r) => r === "owner" || r === "admin");

/**
 * People manage the expenses they added. Admins only step in when that person
 * has left, or nobody could.
 */
export async function canManageExpense(
  logRepo: ActivityLogRepo,
  members: { id: string; leftAt: Date | null }[],
  expense: { id: string; organizationId: string; paidByUserId: string },
  me: { id: string; role: string },
) {
  // Expenses from before the log count as added by whoever paid
  const creatorId =
    (await logRepo.getExpenseCreatorId(expense.organizationId, expense.id)) ??
    expense.paidByUserId;
  const hasLeft = !!members.find((m) => m.id === creatorId)?.leftAt;
  return {
    creatorId,
    allowed: creatorId === me.id || (hasLeft && isGroupAdmin(me.role)),
  };
}

/** Locks the month so it can't be closed while this change is saved. */
export async function assertOpenPeriod(
  groupRepo: GroupRepo,
  groupId: string,
  periodId: string,
) {
  const period = await groupRepo.lockPeriod(groupId, periodId, "share");
  if (!period) throw new UserError("That month doesn't exist in this group.");
  if (period.status === "finalized") {
    throw new UserError("That month is closed. A group admin can reopen it.");
  }
  return period;
}
