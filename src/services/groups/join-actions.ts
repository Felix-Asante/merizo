"use server";

import { getAppUrl } from "@/config/env";
import { withAuthenticatedUser } from "@/lib/auth/server";
import { membershipRepo } from "@/lib/db/pg/drizzle/membership-repo";
import { sendJoinApprovedEmail, sendJoinRequestEmail } from "@/lib/email/group-emails";
import { Logger } from "@/lib/logger";
import { assertGroupMembers } from "@/services/expenses/guards";
import { UserError } from "@/utils/errors/user-error";
import { isGroupAdmin } from "@/utils/group/permissions";
import { after } from "next/server";
import { resolveInvite } from "./resolve-invite";
import { runGroupAction, type ActionResult, type Repos } from "./run-group-action";

const logger = new Logger("JoinActions");
const DAY_MS = 24 * 60 * 60 * 1000;
const WAIT_AFTER_DECLINE_MS = 7 * DAY_MS;

function sendLater(task: () => Promise<void>) {
  after(() =>
    task().catch((error) => logger.error("Failed to send email", error)),
  );
}

/** Joins with a personal invite. Otherwise asks the admins. */
export async function joinGroup(
  code: string,
): ActionResult<{ groupId: string; status: "joined" | "requested" }> {
  return runGroupAction("join group", async (user, repos) => {
    const { groups, memberships, log } = repos;
    const invite = await resolveInvite(groups, memberships, code, true);
    if (!invite) throw new UserError("This invite isn't valid anymore.");
    const { group, personalInviteId, guestId } = invite;
    const groupId = group.id;

    if (!(await memberships.lockGroup(groupId))) {
      throw new UserError("This group was deleted.");
    }
    if (await groups.getActiveMember(groupId, user.id)) {
      return { groupId, status: "joined" as const };
    }

    if (personalInviteId) {
      if (!(await memberships.closeInvite(groupId, personalInviteId, "accepted"))) {
        throw new UserError("This invite isn't valid anymore.");
      }
      const member = await memberships.addMember(groupId, user.id, guestId);
      await log.add(groupId, member.id, {
        action: "member_joined",
        data: { memberId: member.id, guestName: member.guestName },
      });
      return { groupId, status: "joined" as const };
    }

    const previous = await memberships.getJoinRequest(groupId, user.id);
    if (previous?.status === "pending") {
      return { groupId, status: "requested" as const };
    }
    if (
      previous?.status === "declined" &&
      Date.now() - previous.updatedAt.getTime() < WAIT_AFTER_DECLINE_MS
    ) {
      throw new UserError(
        "Your last request was declined. You can ask again after a week, or ask an admin to invite you by email.",
      );
    }

    // Asking, cancelling and asking again shouldn't fill the admins' inboxes
    const now = new Date();
    const wasJustNotified =
      !!previous && now.getTime() - previous.notifiedAt.getTime() < DAY_MS;
    await memberships.saveJoinRequest(
      groupId,
      user.id,
      wasJustNotified ? previous.notifiedAt : now,
    );
    if (!wasJustNotified) {
      const admins = (await groups.getGroupMembers(groupId)).filter(
        (m) => !m.leftAt && isGroupAdmin(m.role),
      );
      sendLater(() =>
        sendJoinRequestEmail(
          admins.map((a) => a.email),
          { userName: user.name, userEmail: user.email, groupName: group.name },
        ),
      );
    }
    return { groupId, status: "requested" as const };
  });
}

export async function cancelJoinRequest(groupId: string): ActionResult {
  return runGroupAction("cancel join request", async (user, { memberships }) => {
    await memberships.setJoinRequestStatus(groupId, user.id, "cancelled");
  });
}

async function assertAdmin(repos: Repos, groupId: string, userId: string) {
  const me = await assertGroupMembers(repos.groups, groupId, userId);
  if (!isGroupAdmin(me.role)) {
    throw new UserError("Only a group admin can do this.");
  }
  return me;
}

export async function answerJoinRequest(
  groupId: string,
  userId: string,
  approve: boolean,
  /** The guest this person turns out to be. */
  guestId?: string,
): ActionResult {
  return runGroupAction("answer join request", async (user, repos) => {
    const { memberships, log } = repos;
    const group = await memberships.lockGroup(groupId);
    const me = await assertAdmin(repos, groupId, user.id);
    const request = await memberships.getJoinRequest(groupId, userId);
    if (request?.status !== "pending") {
      throw new UserError("This request was already answered or cancelled.");
    }

    if (!approve) {
      await memberships.setJoinRequestStatus(groupId, userId, "declined");
      return;
    }

    const member = await memberships.addMember(groupId, userId, guestId);
    if (guestId && !member.guestName) {
      throw new UserError(
        "They can't take that place, because it's gone or they were in this group before. Choose \"Someone new\" instead.",
      );
    }
    await log.add(groupId, me.id, {
      action: "member_joined",
      data: { memberId: member.id, guestName: member.guestName },
    });
    const joined = (await repos.groups.getGroupMembers(groupId)).find(
      (m) => m.id === member.id,
    );
    if (joined) {
      const url = new URL("/", getAppUrl()).href;
      sendLater(() => sendJoinApprovedEmail(joined.email, group.name, url));
    }
  });
}

export async function cancelPersonalInvite(
  groupId: string,
  inviteId: string,
): ActionResult {
  return runGroupAction("cancel invite", async (user, repos) => {
    await assertAdmin(repos, groupId, user.id);
    if (!(await repos.memberships.closeInvite(groupId, inviteId, "canceled"))) {
      throw new UserError("This invite was already used or cancelled.");
    }
  });
}

export async function getMyPendingRequests() {
  return withAuthenticatedUser((user) => membershipRepo.listPendingFor(user.id));
}
