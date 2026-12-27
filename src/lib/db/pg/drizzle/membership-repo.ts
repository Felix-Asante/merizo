import type { DbClientOrTransaction } from "@/lib/db/pg";
import db from "@/lib/db/pg";
import { and, asc, eq, gt, isNotNull, isNull, ne } from "drizzle-orm";
import {
  group,
  invitation,
  joinRequest,
  member,
  session,
  user,
} from "./schemas";

/** Joining, leaving and roles. */
export class MembershipRepo {
  constructor(private readonly db: DbClientOrTransaction) {}

  /** Role and membership changes in a group happen one at a time. */
  async lockGroup(groupId: string) {
    const [row] = await this.db
      .select()
      .from(group)
      .where(and(eq(group.id, groupId), isNull(group.deletedAt)))
      .for("update");
    return row;
  }

  /** Adds a person without an account. Nobody can log in as their user. */
  async addGuest(groupId: string, name: string) {
    const userId = crypto.randomUUID();
    await this.db.insert(user).values({
      id: userId,
      name,
      email: `${crypto.randomUUID()}@guest.invalid`,
    });
    const [row] = await this.db
      .insert(member)
      .values({
        id: crypto.randomUUID(),
        organizationId: groupId,
        userId,
        role: "member",
        isGuest: true,
        createdAt: new Date(),
      })
      .returning();
    return row;
  }

  /**
   * Gives a guest's place, with its expenses and payments, to a real user.
   * Returns null if the guest is gone or the user already has a place.
   */
  private async claimGuest(groupId: string, userId: string, guestId: string) {
    const [existing] = await this.db
      .select({ id: member.id })
      .from(member)
      .where(
        and(eq(member.organizationId, groupId), eq(member.userId, userId)),
      );
    if (existing) return null;

    const [guest] = await this.db
      .select({ userId: member.userId, name: user.name })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(
        and(
          eq(member.id, guestId),
          eq(member.organizationId, groupId),
          eq(member.isGuest, true),
          isNull(member.leftAt),
        ),
      );
    if (!guest) return null;

    const [row] = await this.db
      .update(member)
      .set({ userId, isGuest: false })
      .where(eq(member.id, guestId))
      .returning();
    // Only now, because deleting a user also deletes their memberships
    await this.db.delete(user).where(eq(user.id, guest.userId));
    return { id: row.id, guestName: guest.name };
  }

  /** Takes over a guest's place if one is given and still free. */
  async addMember(
    groupId: string,
    userId: string,
    guestId?: string | null,
  ): Promise<{ id: string; guestName?: string }> {
    const joined =
      (guestId && (await this.claimGuest(groupId, userId, guestId))) ||
      (await this.addOrRestoreMember(groupId, userId));
    await this.deleteJoinRequest(groupId, userId);
    // Someone without a group starts in this one
    await this.db
      .update(session)
      .set({ activeOrganizationId: groupId })
      .where(
        and(eq(session.userId, userId), isNull(session.activeOrganizationId)),
      );
    return joined;
  }

  /** Brings back the old membership when someone returns. */
  private async addOrRestoreMember(groupId: string, userId: string) {
    const [row] = await this.db
      .insert(member)
      .values({
        id: crypto.randomUUID(),
        organizationId: groupId,
        userId,
        role: "member",
        createdAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [member.organizationId, member.userId],
        set: { leftAt: null, role: "member" },
      })
      .returning({ id: member.id });
    return row;
  }

  async markLeft(memberId: string) {
    await this.db
      .update(member)
      .set({ leftAt: new Date(), role: "member" })
      .where(eq(member.id, memberId));
  }

  /** Points the user's open sessions at another of their groups, if any. */
  async moveSessionsFrom(groupId: string, userId: string) {
    const [next] = await this.db
      .select({ groupId: member.organizationId })
      .from(member)
      .where(
        and(
          eq(member.userId, userId),
          isNull(member.leftAt),
          ne(member.organizationId, groupId),
        ),
      )
      .orderBy(asc(member.createdAt))
      .limit(1);
    await this.db
      .update(session)
      .set({ activeOrganizationId: next?.groupId ?? null })
      .where(
        and(
          eq(session.userId, userId),
          eq(session.activeOrganizationId, groupId),
        ),
      );
  }

  async setRole(memberId: string, role: "owner" | "admin" | "member") {
    await this.db.update(member).set({ role }).where(eq(member.id, memberId));
  }

  async updateGroup(
    groupId: string,
    values: Partial<
      Pick<typeof group.$inferInsert, "name" | "type" | "currency" | "inviteCode">
    >,
  ) {
    await this.db.update(group).set(values).where(eq(group.id, groupId));
  }

  /**
   * Hides the group and ends every membership, so nobody can reach its data.
   * Both get the same time, which tells who was in it if it's ever restored.
   */
  async softDeleteGroup(groupId: string) {
    const deletedAt = new Date();
    await this.db
      .update(group)
      .set({ deletedAt })
      .where(eq(group.id, groupId));
    await this.db
      .update(member)
      .set({ leftAt: deletedAt })
      .where(and(eq(member.organizationId, groupId), isNull(member.leftAt)));
    await this.db
      .update(joinRequest)
      .set({ status: "cancelled", updatedAt: deletedAt })
      .where(
        and(
          eq(joinRequest.organizationId, groupId),
          eq(joinRequest.status, "pending"),
        ),
      );
    await this.db
      .update(invitation)
      .set({ status: "canceled" })
      .where(
        and(
          eq(invitation.organizationId, groupId),
          eq(invitation.status, "pending"),
        ),
      );
  }

  // Join requests

  async getJoinRequest(groupId: string, userId: string) {
    const [row] = await this.db
      .select()
      .from(joinRequest)
      .where(
        and(
          eq(joinRequest.organizationId, groupId),
          eq(joinRequest.userId, userId),
        ),
      )
      .for("update");
    return row;
  }

  async saveJoinRequest(groupId: string, userId: string, notifiedAt: Date) {
    const now = new Date();
    await this.db
      .insert(joinRequest)
      .values({
        id: crypto.randomUUID(),
        organizationId: groupId,
        userId,
        status: "pending",
        notifiedAt,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [joinRequest.organizationId, joinRequest.userId],
        set: { status: "pending", notifiedAt, updatedAt: now },
      });
  }

  async setJoinRequestStatus(
    groupId: string,
    userId: string,
    status: "cancelled" | "declined",
  ) {
    await this.db
      .update(joinRequest)
      .set({ status, updatedAt: new Date() })
      .where(
        and(
          eq(joinRequest.organizationId, groupId),
          eq(joinRequest.userId, userId),
          eq(joinRequest.status, "pending"),
        ),
      );
  }

  async deleteJoinRequest(groupId: string, userId: string) {
    await this.db
      .delete(joinRequest)
      .where(
        and(
          eq(joinRequest.organizationId, groupId),
          eq(joinRequest.userId, userId),
        ),
      );
  }

  async listJoinRequests(groupId: string) {
    return this.db
      .select({
        userId: user.id,
        name: user.name,
        email: user.email,
        requestedAt: joinRequest.updatedAt,
      })
      .from(joinRequest)
      .innerJoin(user, eq(user.id, joinRequest.userId))
      .where(
        and(
          eq(joinRequest.organizationId, groupId),
          eq(joinRequest.status, "pending"),
        ),
      )
      .orderBy(asc(joinRequest.updatedAt));
  }

  /** The user's own requests that are still waiting. */
  async listPendingFor(userId: string) {
    return this.db
      .select({ groupId: group.id, groupName: group.name })
      .from(joinRequest)
      .innerJoin(group, eq(group.id, joinRequest.organizationId))
      .where(
        and(eq(joinRequest.userId, userId), eq(joinRequest.status, "pending")),
      )
      .orderBy(asc(joinRequest.updatedAt));
  }

  // Personal invites: an admin's email with a link that works once

  async getPersonalInvite(tokenHash: string, lock = false) {
    const query = this.db
      .select()
      .from(invitation)
      .where(
        and(
          eq(invitation.tokenHash, tokenHash),
          eq(invitation.status, "pending"),
          gt(invitation.expiresAt, new Date()),
        ),
      );
    const [row] = await (lock ? query.for("update") : query);
    return row;
  }

  async listPersonalInvites(groupId: string) {
    return this.db
      .select({
        id: invitation.id,
        email: invitation.email,
        expiresAt: invitation.expiresAt,
        guestId: invitation.guestId,
      })
      .from(invitation)
      .where(
        and(
          eq(invitation.organizationId, groupId),
          eq(invitation.status, "pending"),
          isNotNull(invitation.tokenHash),
          gt(invitation.expiresAt, new Date()),
        ),
      )
      .orderBy(asc(invitation.createdAt));
  }

  async cancelGuestInvites(guestId: string) {
    await this.db
      .update(invitation)
      .set({ status: "canceled" })
      .where(
        and(eq(invitation.guestId, guestId), eq(invitation.status, "pending")),
      );
  }

  /** Returns false if it was already used or cancelled. */
  async closeInvite(
    groupId: string,
    inviteId: string,
    status: "accepted" | "canceled",
  ) {
    const rows = await this.db
      .update(invitation)
      .set({ status })
      .where(
        and(
          eq(invitation.id, inviteId),
          eq(invitation.organizationId, groupId),
          eq(invitation.status, "pending"),
        ),
      )
      .returning({ id: invitation.id });
    return rows.length > 0;
  }
}

export const membershipRepo = new MembershipRepo(db);
