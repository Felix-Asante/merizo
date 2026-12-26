"use server";

import { getAppUrl } from "@/config/env";
import { withAuthenticatedUser } from "@/lib/auth/server";
import { GroupRepo, groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { sendEmails } from "@/lib/email";
import { assertGroupMembers } from "@/services/expenses/guards";
import { UserError } from "@/utils/errors/user-error";
import { isGroupAdmin } from "@/utils/group/permissions";
import { createInviteToken } from "./invite-token";
import { Logger } from "@/lib/logger";
import { getJoinPath } from "@/utils/group/join-path";
import { inviteEmailsSchema } from "@/validation/group-validation";
import { revalidatePath } from "next/cache";

const logger = new Logger("InviteActions");

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_INVITES_PER_DAY = 30;

/** Emails a join link. Skips members and anyone invited in the last day. */
export async function inviteMembers(
  groupId: string,
  emails: string[],
  /** Lets the one person invited take over this guest's place. */
  guestId?: string,
): Promise<{ error: string | null; sent: number }> {
  try {
    const requested = new Set(inviteEmailsSchema.parse(emails));

    return await withAuthenticatedUser(async (user) => {
      const plan = await withTransaction(async (tx) => {
        const repo = new GroupRepo(tx);
        const me = await assertGroupMembers(repo, groupId, user.id);
        const members = await repo.getGroupMembers(groupId);
        // An admin's invite lets the person in without approval
        const isAdmin = isGroupAdmin(me.role);

        const guest = guestId && members.find((m) => m.id === guestId);
        if (guestId && (!guest || !guest.isGuest || guest.leftAt)) {
          throw new UserError("They already joined or left the group.");
        }
        if (guestId && (!isAdmin || requested.size !== 1)) {
          throw new UserError("Only a group admin can invite one person here.");
        }

        // One request at a time per user, so the daily limit can't be raced
        await repo.lockUser(user.id);
        const recent = await repo.getInvitationsSince(
          groupId,
          user.id,
          new Date(Date.now() - DAY_MS),
        );

        for (const m of members) {
          if (!m.leftAt) requested.delete(m.email.toLowerCase());
        }
        for (const i of recent) {
          const isRepeat =
            i.organizationId === groupId &&
            i.status === "pending" &&
            // An admin can follow up on a member's invite
            (i.isPersonal || !isAdmin);
          if (isRepeat) requested.delete(i.email);
        }

        const sentToday = recent.filter((i) => i.inviterId === user.id).length;
        if (sentToday + requested.size > MAX_INVITES_PER_DAY) return null;

        const group = await repo.getById(groupId);
        const drafts = [...requested].map((email) => ({
          id: crypto.randomUUID(),
          email,
          ...(isAdmin ? createInviteToken() : { token: null, tokenHash: null }),
        }));
        await repo.createInvitations(
          drafts.map(({ id, email, tokenHash }) => ({
            id,
            organizationId: groupId,
            email,
            role: "member",
            tokenHash,
            guestId,
            inviterId: user.id,
            createdAt: new Date(),
            expiresAt: new Date(Date.now() + 7 * DAY_MS),
          })),
        );
        return {
          group,
          invitations: drafts,
          guestName: guest ? guest.name : null,
        };
      });

      if (!plan) {
        return {
          error: `You can send ${MAX_INVITES_PER_DAY} invites a day. Share the invite link instead.`,
          sent: 0,
        };
      }

      const { group, invitations, guestName } = plan;
      if (invitations.length === 0) return { error: null, sent: 0 };

      try {
        await sendEmails(
          invitations.map(({ email, token }) => ({
            to: email,
            subject: "You're invited to share expenses on Merizo",
            heading: `Join ${group.name}`,
            body: `${user.name} invited you to share expenses in "${group.name}" on Merizo.${
              guestName
                ? ` You're already in it as "${guestName}", and your costs so far are waiting for you.`
                : ""
            }`,
            action: {
              label: "Join group",
              url: new URL(getJoinPath(token ?? group.inviteCode), getAppUrl())
                .href,
            },
            footer: `${
              token
                ? "This link is only for you. It works once and expires in 7 days."
                : "A group admin will approve your request to join."
            } If you don't know this person, you can ignore this email.`,
          })),
        );
      } catch (error) {
        // Nothing went out, so let them try again
        await groupRepo.deleteInvitations(invitations.map((i) => i.id));
        throw error;
      }

      revalidatePath("/group");
      return { error: null, sent: invitations.length };
    });
  } catch (error) {
    logger.error("Failed to invite members", error as Error);
    return {
      error:
        error instanceof UserError
          ? error.message
          : "We couldn't send the invites. Please try again.",
      sent: 0,
    };
  }
}
