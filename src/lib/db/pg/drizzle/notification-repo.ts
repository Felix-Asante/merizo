import type { DbClientOrTransaction } from "@/lib/db/pg";
import db from "@/lib/db/pg";
import { and, asc, eq, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import {
  expense,
  member,
  paymentReminder,
  settlementItems,
  settlements,
  user,
} from "./schemas";

export type EmailPreferences = {
  emailPayments: boolean;
  emailSummary: boolean;
};

export class NotificationRepo {
  constructor(private readonly db: DbClientOrTransaction) {}

  /** Undefined for people who left or have no account. */
  async getRecipient(memberId: string) {
    const [row] = await this.db
      .select({
        name: user.name,
        email: user.email,
        wantsPayments: user.emailPayments,
      })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(
        and(
          eq(member.id, memberId),
          eq(member.isGuest, false),
          isNull(member.leftAt),
        ),
      );
    return row;
  }

  /** Returns false if they were already reminded since then. */
  async claimReminder(fromMemberId: string, toMemberId: string, since: Date) {
    const sentAt = new Date();
    const rows = await this.db
      .insert(paymentReminder)
      .values({ fromMemberId, toMemberId, sentAt })
      .onConflictDoUpdate({
        target: [paymentReminder.fromMemberId, paymentReminder.toMemberId],
        set: { sentAt },
        setWhere: lt(paymentReminder.sentAt, since),
      })
      .returning({ sentAt: paymentReminder.sentAt });
    return rows.length > 0;
  }

  /** Payments recorded between two people, including undone ones. */
  async countPaymentsSince(fromId: string, toId: string, since: Date) {
    const [row] = await this.db
      .select({
        // The months of one payment are saved with the same time
        count: sql<number>`COUNT(DISTINCT ${settlements.createdAt})::int`,
      })
      .from(settlements)
      .innerJoin(
        settlementItems,
        eq(settlementItems.settlementId, settlements.id),
      )
      .where(
        and(
          eq(settlementItems.fromMemberId, fromId),
          eq(settlementItems.toMemberId, toId),
          gte(settlements.createdAt, since),
        ),
      );
    return row.count;
  }

  async getPreferences(userId: string): Promise<EmailPreferences> {
    const [row] = await this.db
      .select({
        emailPayments: user.emailPayments,
        emailSummary: user.emailSummary,
      })
      .from(user)
      .where(eq(user.id, userId));
    return row;
  }

  async updatePreferences(userId: string, values: EmailPreferences) {
    await this.db.update(user).set(values).where(eq(user.id, userId));
  }

  /**
   * Marks the next people as sent this week and returns them, so a second run
   * at the same time can't email them twice.
   */
  async claimSummaries(weekStart: Date, limit: number) {
    const due = this.db
      .select({ id: user.id })
      .from(user)
      .where(
        and(
          eq(user.emailVerified, true),
          eq(user.emailSummary, true),
          lt(user.createdAt, weekStart),
          or(isNull(user.summarySentAt), lt(user.summarySentAt, weekStart)),
        ),
      )
      .orderBy(asc(user.id))
      .limit(limit)
      .for("update", { skipLocked: true });
    return this.db
      .update(user)
      .set({ summarySentAt: new Date() })
      .where(inArray(user.id, due))
      .returning({ id: user.id, email: user.email });
  }

  /** Lets the next run try these people again. */
  async releaseSummaries(userIds: string[]) {
    await this.db
      .update(user)
      .set({ summarySentAt: null })
      .where(inArray(user.id, userIds));
  }

  async countExpensesSince(groupId: string, since: Date) {
    return this.db.$count(
      expense,
      and(
        eq(expense.organizationId, groupId),
        isNull(expense.deletedAt),
        gte(expense.createdAt, since),
      ),
    );
  }
}

export const notificationRepo = new NotificationRepo(db);
