import type { DbClientOrTransaction } from "@/lib/db/pg";
import { and, asc, eq, isNull, lt, or, sql } from "drizzle-orm";
import { MembershipRepo } from "./membership-repo";
import {
  account,
  group,
  invitation,
  joinRequest,
  member,
  session,
  user,
  verification,
} from "./schemas";

export class AccountRepo {
  constructor(private readonly db: DbClientOrTransaction) {}

  /** Always in the same order, so two deletions can't deadlock. */
  async getGroupIds(userId: string) {
    const rows = await this.db
      .select({ id: member.organizationId })
      .from(member)
      .where(and(eq(member.userId, userId), isNull(member.leftAt)))
      .orderBy(asc(member.organizationId));
    return rows.map((r) => r.id);
  }

  /** Hands over ownership if needed. Soft-deletes the group if nobody is left. */
  async leaveGroup(groupId: string, userId: string) {
    await this.db
      .select({ id: group.id })
      .from(group)
      .where(eq(group.id, groupId))
      .for("update");

    const active = await this.db
      .select({
        id: member.id,
        userId: member.userId,
        role: member.role,
        isGuest: member.isGuest,
      })
      .from(member)
      .where(and(eq(member.organizationId, groupId), isNull(member.leftAt)))
      .orderBy(asc(member.createdAt));
    const others = active.filter((m) => m.userId !== userId && !m.isGuest);

    if (others.length === 0) {
      await new MembershipRepo(this.db).softDeleteGroup(groupId);
      return;
    }

    if (!others.some((m) => m.role === "owner")) {
      await this.db
        .update(member)
        .set({ role: "owner" })
        .where(
          eq(member.id, (others.find((m) => m.role === "admin") ?? others[0]).id),
        );
    }
    await this.db
      .update(member)
      .set({ leftAt: new Date(), role: "member" })
      .where(
        and(eq(member.organizationId, groupId), eq(member.userId, userId)),
      );
  }

  /** Attempts in the current 15 minutes, including this one. */
  async countPasswordAttempt(userId: string) {
    const id = `password-check:${userId}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
    const [row] = await this.db
      .insert(verification)
      .values({ id, identifier: id, value: "1", expiresAt })
      .onConflictDoUpdate({
        target: verification.id,
        set: {
          value: sql`CASE WHEN ${lt(verification.expiresAt, now)} THEN '1' ELSE (${verification.value}::int + 1)::text END`,
          expiresAt: sql`CASE WHEN ${lt(verification.expiresAt, now)} THEN ${sql.param(expiresAt, verification.expiresAt)}::timestamp ELSE ${verification.expiresAt} END`,
        },
      })
      .returning({ count: verification.value });
    return Number(row.count);
  }

  async clearPasswordAttempts(userId: string) {
    await this.db
      .delete(verification)
      .where(eq(verification.id, `password-check:${userId}`));
  }

  async anonymizeUser(userId: string, email: string) {
    await this.db.delete(session).where(eq(session.userId, userId));
    await this.db.delete(account).where(eq(account.userId, userId));
    await this.db.delete(joinRequest).where(eq(joinRequest.userId, userId));
    // Pending password resets
    await this.db.delete(verification).where(eq(verification.value, userId));
    await this.db
      .delete(invitation)
      .where(
        or(
          eq(invitation.inviterId, userId),
          eq(invitation.email, email.toLowerCase()),
        ),
      );
    await this.db
      .update(user)
      .set({
        name: "Deleted user",
        email: `${userId}@deleted.invalid`,
        emailVerified: false,
        image: null,
      })
      .where(eq(user.id, userId));
  }
}
