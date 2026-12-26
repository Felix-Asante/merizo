"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { expenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { membershipRepo } from "@/lib/db/pg/drizzle/membership-repo";
import { computeUserBalance } from "@/lib/settlement-engine";
import { assertGroupMembers } from "@/services/expenses/guards";
import { UserError } from "@/utils/errors/user-error";
import { generateGroupCode } from "@/utils/group/code-generator";
import {
  canRemoveMember,
  isGroupAdmin,
  isGroupOwner,
} from "@/utils/group/permissions";
import {
  createGroupSchema,
  guestNameSchema,
  type GroupDetailsValues,
} from "@/validation/group-validation";
import { runGroupAction, type ActionResult, type Repos } from "./run-group-action";

export type ManageGroupData = Awaited<ReturnType<typeof getManageGroupData>>;

export async function getManageGroupData(groupId: string) {
  return withAuthenticatedUser(async (user) => {
    const me = await assertGroupMembers(groupRepo, groupId, user.id);
    const isAdmin = isGroupAdmin(me.role);
    const [group, members, balances, hasRecords, requests, invites] =
      await Promise.all([
        groupRepo.getById(groupId),
        groupRepo.getGroupMembers(groupId),
        expenseRepo.getMemberBalances(groupId),
        expenseRepo.hasRecords(groupId),
        isAdmin ? membershipRepo.listJoinRequests(groupId) : [],
        isAdmin ? membershipRepo.listPersonalInvites(groupId) : [],
      ]);

    return {
      group: {
        id: group.id,
        name: group.name,
        type: group.type,
        currency: group.currency,
        inviteCode: group.inviteCode,
      },
      me: { id: me.id, role: me.role },
      members: members
        .filter((m) => !m.leftAt)
        .map((m) => ({
          id: m.id,
          name: m.name,
          email: isAdmin && !m.isGuest ? m.email : null,
          role: m.role,
          isGuest: m.isGuest,
          balance: computeUserBalance(balances, m.id),
        })),
      canChangeCurrency: isGroupOwner(me.role) && !hasRecords,
      requests,
      invites: invites.map(({ guestId, ...invite }) => ({
        ...invite,
        guestName: members.find((m) => m.id === guestId)?.name,
      })),
    };
  });
}

/** Locks the group, so roles can't change between checking and saving. */
async function lockAndGetMe({ groups, memberships }: Repos, groupId: string, userId: string) {
  const group = await memberships.lockGroup(groupId);
  const me = await assertGroupMembers(groups, groupId, userId);
  return { group, me };
}

async function getTarget({ groups }: Repos, groupId: string, memberId: string) {
  const members = await groups.getGroupMembers(groupId);
  const target = members.find((m) => m.id === memberId && !m.leftAt);
  if (!target) throw new UserError("This person isn't in the group anymore.");
  return target;
}

function assertHasAccount({ name, isGuest }: { name: string; isGuest: boolean }) {
  if (isGuest) throw new UserError(`${name} needs an account first.`);
}

export async function updateGroupDetails(
  groupId: string,
  values: GroupDetailsValues,
): ActionResult {
  return runGroupAction("update group", async (user, repos) => {
    const body = createGroupSchema.parse(values);
    const { group, me } = await lockAndGetMe(repos, groupId, user.id);
    if (!isGroupAdmin(me.role)) {
      throw new UserError("Only a group admin can change these details.");
    }
    if (body.currency !== group.currency) {
      if (!isGroupOwner(me.role)) {
        throw new UserError("Only the group's owner can change the currency.");
      }
      if (await repos.expenses.hasRecords(groupId)) {
        throw new UserError(
          "The currency can't change once the group has expenses or payments.",
        );
      }
    }

    const next = { ...body, type: body.type ?? null };
    const fields = ["name", "type", "currency"] as const;
    const changes = fields
      .filter((field) => next[field] !== group[field])
      .map((field) => ({ field, from: group[field], to: next[field] }));
    if (changes.length === 0) return;

    await repos.memberships.updateGroup(groupId, next);
    await repos.log.add(groupId, me.id, {
      action: "group_edited",
      data: { changes },
    });
  });
}

/** The shared link and code stop working. Personal invites stay valid. */
export async function resetInviteCode(groupId: string): ActionResult {
  return runGroupAction("reset invite link", async (user, repos) => {
    const { me } = await lockAndGetMe(repos, groupId, user.id);
    if (!isGroupAdmin(me.role)) {
      throw new UserError("Only a group admin can reset the invite link.");
    }
    await repos.memberships.updateGroup(groupId, {
      inviteCode: generateGroupCode(),
    });
    await repos.log.add(groupId, me.id, {
      action: "invite_link_reset",
      data: {},
    });
  });
}

/** Someone who shares costs but hasn't signed up. */
export async function addGuest(groupId: string, name: string): ActionResult {
  return runGroupAction("add guest", async (user, repos) => {
    const result = guestNameSchema.safeParse(name);
    if (!result.success) throw new UserError(result.error.issues[0].message);
    const { me } = await lockAndGetMe(repos, groupId, user.id);
    if (!isGroupAdmin(me.role)) {
      throw new UserError("Only a group admin can add people.");
    }
    const isTaken = (await repos.groups.getGroupMembers(groupId)).some(
      (m) =>
        !m.leftAt && m.name.toLowerCase() === result.data.toLowerCase(),
    );
    if (isTaken) {
      throw new UserError(`"${result.data}" is already in the group.`);
    }
    const guest = await repos.memberships.addGuest(groupId, result.data);
    await repos.log.add(groupId, me.id, {
      action: "guest_added",
      data: { memberId: guest.id },
    });
  });
}

export async function setMemberAdmin(
  groupId: string,
  memberId: string,
  admin: boolean,
): ActionResult {
  return runGroupAction("change role", async (user, repos) => {
    const { me } = await lockAndGetMe(repos, groupId, user.id);
    const target = await getTarget(repos, groupId, memberId);
    if (!isGroupOwner(me.role) || isGroupOwner(target.role)) {
      throw new UserError("Only the group's owner can choose admins.");
    }
    assertHasAccount(target);
    if (isGroupAdmin(target.role) === admin) return;
    await repos.memberships.setRole(memberId, admin ? "admin" : "member");
    await repos.log.add(groupId, me.id, {
      action: admin ? "admin_added" : "admin_removed",
      data: { memberId },
    });
  });
}

export async function transferOwnership(
  groupId: string,
  memberId: string,
): ActionResult {
  return runGroupAction("transfer ownership", async (user, repos) => {
    const { me } = await lockAndGetMe(repos, groupId, user.id);
    const target = await getTarget(repos, groupId, memberId);
    if (!isGroupOwner(me.role)) {
      throw new UserError("Only the group's owner can do this.");
    }
    assertHasAccount(target);
    if (target.id === me.id) return;
    await repos.memberships.setRole(target.id, "owner");
    await repos.memberships.setRole(me.id, "admin");
    await repos.log.add(groupId, me.id, {
      action: "ownership_transferred",
      data: { memberId },
    });
  });
}

/** Removes someone, or lets the current member leave when it's their own id. */
export async function removeMember(
  groupId: string,
  memberId: string,
): ActionResult {
  return runGroupAction("remove member", async (user, repos) => {
    const { me } = await lockAndGetMe(repos, groupId, user.id);
    const target = await getTarget(repos, groupId, memberId);
    const isLeaving = target.id === me.id;
    if (isLeaving && isGroupOwner(me.role)) {
      throw new UserError(
        "Make someone else the owner first, or delete the group.",
      );
    }
    if (!isLeaving && !canRemoveMember(me, target)) {
      throw new UserError("You can't remove this person.");
    }
    await repos.memberships.markLeft(target.id);
    if (target.isGuest) await repos.memberships.cancelGuestInvites(target.id);
    await repos.memberships.moveSessionsFrom(groupId, target.userId);
    await repos.log.add(groupId, me.id, {
      action: isLeaving ? "member_left" : "member_removed",
      data: { memberId },
    });
  });
}

export async function deleteGroup(
  groupId: string,
  confirmName: string,
): ActionResult {
  return runGroupAction("delete group", async (user, repos) => {
    const { group, me } = await lockAndGetMe(repos, groupId, user.id);
    if (!isGroupOwner(me.role)) {
      throw new UserError("Only the group's owner can delete it.");
    }
    if (confirmName.trim() !== group.name.trim()) {
      throw new UserError("The name doesn't match.");
    }
    for (const m of await repos.groups.getGroupMembers(groupId)) {
      await repos.memberships.moveSessionsFrom(groupId, m.userId);
    }
    await repos.memberships.softDeleteGroup(groupId);
    await repos.log.add(groupId, me.id, { action: "group_deleted", data: {} });
  });
}
