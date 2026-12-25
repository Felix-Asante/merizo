"use server";

import { getAppUrl } from "@/config/env";
import { withAuthenticatedUser } from "@/lib/auth/server";
import { GroupRepo, groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { sendEmails } from "@/lib/email";
import { Logger } from "@/lib/logger";
import { getJoinPath } from "@/utils/group/join-path";
import { inviteEmailsSchema } from "@/validation/group-validation";

const logger = new Logger("InviteActions");

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_INVITES_PER_DAY = 30;

/** Emails a join link. Skips members and anyone invited in the last day. */
export async function inviteMembers(
  groupId: string,
  emails: string[],
): Promise<{ error: string | null; sent: number }> {
  try {
    const requested = new Set(inviteEmailsSchema.parse(emails));

    return await withAuthenticatedUser(async (user) => {
      const plan = await withTransaction(async (tx) => {
        const repo = new GroupRepo(tx);
        const members = await repo.getGroupMembers(groupId);
        if (!members.some((m) => m.userId === user.id && !m.leftAt)) {
          throw new Error("Forbidden: You are not a member of this group");
        }

        // One request at a time per user, so the daily limit can't be raced
        await repo.lockUser(user.id);
        const recent = await repo.getInvitationsSince(
          groupId,
          user.id,
          new Date(Date.now() - DAY_MS),
        );

        for (const m of members) requested.delete(m.email.toLowerCase());
        for (const i of recent) {
          if (i.organizationId === groupId) requested.delete(i.email);
        }

        const sentToday = recent.filter((i) => i.inviterId === user.id).length;
        if (sentToday + requested.size > MAX_INVITES_PER_DAY) return null;

        const group = await repo.getById(groupId);
        const invitations = await repo.createInvitations(
          [...requested].map((email) => ({
            id: crypto.randomUUID(),
            organizationId: groupId,
            email,
            role: "member",
            inviterId: user.id,
            createdAt: new Date(),
            expiresAt: new Date(Date.now() + 7 * DAY_MS),
          })),
        );
        return { group, invitations };
      });

      if (!plan) {
        return {
          error: `You can send ${MAX_INVITES_PER_DAY} invites a day. Share the invite link instead.`,
          sent: 0,
        };
      }

      const { group, invitations } = plan;
      if (invitations.length === 0) return { error: null, sent: 0 };

      try {
        await sendEmails(
          invitations.map(({ email }) => ({
            to: email,
            subject: "You're invited to share expenses on Merizo",
            heading: `Join ${group.name}`,
            body: `${user.name} invited you to share expenses in "${group.name}" on Merizo.`,
            action: {
              label: "Join group",
              url: new URL(getJoinPath(group.inviteCode), getAppUrl()).href,
            },
            footer: "If you don't know this person, you can ignore this email.",
          })),
        );
      } catch (error) {
        // Nothing went out, so let them try again
        await groupRepo.deleteInvitations(invitations.map((i) => i.id));
        throw error;
      }

      return { error: null, sent: invitations.length };
    });
  } catch (error) {
    logger.error("Failed to invite members", error as Error);
    return {
      error: "We couldn't send the invites. Please try again.",
      sent: 0,
    };
  }
}
