import type { DbClientOrTransaction } from "@/lib/db/pg";
import {
  eq,
  and,
  or,
  gt,
  sql,
  desc,
  ilike,
  inArray,
  isNull,
  type InferInsertModel,
} from "drizzle-orm";
import {
  member,
  group,
  user,
  monthlyPeriods,
  expense,
  expenseSplit,
  invitation,
} from "./schemas";
import db from "@/lib/db/pg";

export class GroupRepo {
  constructor(private readonly db: DbClientOrTransaction) {}

  async getUserGroups(userId: string) {
    const groups = await this.db
      .select({
        id: group.id,
        name: group.name,
        slug: group.slug,
        logo: group.logo,
        inviteCode: group.inviteCode,
        memberCount:
          sql<number>`(SELECT COUNT(*)::int FROM ${member} WHERE ${member.organizationId} = ${group.id} AND ${member.leftAt} IS NULL)`.as(
            "member_count",
          ),
      })
      .from(group)
      .innerJoin(member, eq(group.id, member.organizationId))
      .where(and(eq(member.userId, userId), isNull(member.leftAt)))
      .groupBy(group.id, group.name, group.slug, group.logo, group.inviteCode);

    return groups;
  }

  async getGroupByInviteCode(inviteCode: string) {
    const groupData = await this.db
      .select()
      .from(group)
      .where(eq(group.inviteCode, inviteCode));
    return groupData[0];
  }

  async getActiveMember(groupId: string, userId: string) {
    const memberData = await this.db
      .select()
      .from(member)
      .where(
        and(
          eq(member.organizationId, groupId),
          eq(member.userId, userId),
          isNull(member.leftAt),
        ),
      );
    return memberData[0];
  }

  /** Includes people who left. Check leftAt before giving access. */
  async getGroupMembers(groupId: string) {
    const members = await this.db
      .select({
        id: member.id,
        userId: member.userId,
        name: user.name,
        email: user.email,
        role: member.role,
        createdAt: member.createdAt,
        leftAt: member.leftAt,
      })
      .from(member)
      .innerJoin(user, eq(member.userId, user.id))
      .where(eq(member.organizationId, groupId));
    return members;
  }

  /** Holds the user's row until the transaction ends. */
  async lockUser(userId: string) {
    await this.db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.id, userId))
      .for("update");
  }

  /** Invitations to the group, or sent by the user to any group. */
  async getInvitationsSince(groupId: string, inviterId: string, since: Date) {
    return this.db
      .select({
        email: invitation.email,
        organizationId: invitation.organizationId,
        inviterId: invitation.inviterId,
      })
      .from(invitation)
      .where(
        and(
          gt(invitation.createdAt, since),
          or(
            eq(invitation.organizationId, groupId),
            eq(invitation.inviterId, inviterId),
          ),
        ),
      );
  }

  async createInvitations(values: InferInsertModel<typeof invitation>[]) {
    if (values.length === 0) return [];
    return this.db.insert(invitation).values(values).returning();
  }

  async deleteInvitations(ids: string[]) {
    await this.db.delete(invitation).where(inArray(invitation.id, ids));
  }

  async getOrCreateMonthlyPeriod(groupId: string, year: number, month: number) {
    // The unique index makes this safe when two requests race
    await this.db
      .insert(monthlyPeriods)
      .values({
        id: crypto.randomUUID(),
        organizationId: groupId,
        year,
        month,
        status: "open",
      })
      .onConflictDoNothing();

    const [period] = await this.db
      .select()
      .from(monthlyPeriods)
      .where(
        and(
          eq(monthlyPeriods.organizationId, groupId),
          eq(monthlyPeriods.year, year),
          eq(monthlyPeriods.month, month),
        ),
      );
    return period;
  }

  async lockPeriod(
    groupId: string,
    periodId: string,
    strength: "share" | "update",
  ) {
    const [period] = await this.db
      .select()
      .from(monthlyPeriods)
      .where(
        and(
          eq(monthlyPeriods.id, periodId),
          eq(monthlyPeriods.organizationId, groupId),
        ),
      )
      .for(strength);
    return period;
  }

  /** Closes the month for the given member, or reopens it for null. */
  async setPeriodStatus(periodId: string, closedByMemberId: string | null) {
    await this.db
      .update(monthlyPeriods)
      .set({
        status: closedByMemberId ? "finalized" : "open",
        finalizedAt: closedByMemberId ? new Date() : null,
        finalizedByUserId: closedByMemberId,
      })
      .where(eq(monthlyPeriods.id, periodId));
  }

  async getById(groupId: string) {
    const groupData = await this.db
      .select()
      .from(group)
      .where(eq(group.id, groupId));
    return groupData[0];
  }

  async getRecentActivity(groupId: string, limit = 10) {
    const recentExpenses = await this.db
      .select({
        id: expense.id,
        type: sql<"expense">`'expense'`.as("activity_type"),
        title: expense.title,
        amount: expense.amount,
        paidByMemberId: expense.paidByUserId,
        paidByName: user.name,
        createdAt: expense.createdAt,
        periodStatus: monthlyPeriods.status,
      })
      .from(expense)
      .innerJoin(member, eq(member.id, expense.paidByUserId))
      .innerJoin(user, eq(user.id, member.userId))
      .innerJoin(monthlyPeriods, eq(monthlyPeriods.id, expense.periodId))
      .where(eq(expense.organizationId, groupId))
      .orderBy(desc(expense.createdAt))
      .limit(limit);

    return recentExpenses;
  }

  async getFilteredActivity(
    groupId: string,
    filters: {
      memberId?: string;
      periodId?: string;
      search?: string;
      page?: number;
      pageSize?: number;
    },
  ) {
    const { memberId, periodId, search, page = 1, pageSize = 20 } = filters;
    const offset = (page - 1) * pageSize;

    const conditions = [eq(expense.organizationId, groupId)];
    if (memberId) conditions.push(eq(expense.paidByUserId, memberId));
    if (periodId) conditions.push(eq(expense.periodId, periodId));
    if (search) conditions.push(ilike(expense.title, `%${search}%`));

    const rows = await this.db
      .select({
        id: expense.id,
        title: expense.title,
        amount: expense.amount,
        paidByMemberId: expense.paidByUserId,
        paidByName: user.name,
        createdAt: expense.createdAt,
        periodId: expense.periodId,
        periodYear: monthlyPeriods.year,
        periodMonth: monthlyPeriods.month,
        periodStatus: monthlyPeriods.status,
      })
      .from(expense)
      .innerJoin(member, eq(member.id, expense.paidByUserId))
      .innerJoin(user, eq(user.id, member.userId))
      .innerJoin(monthlyPeriods, eq(monthlyPeriods.id, expense.periodId))
      .where(and(...conditions))
      .orderBy(desc(expense.createdAt))
      .limit(pageSize)
      .offset(offset);

    const [{ count }] = await this.db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(expense)
      .innerJoin(monthlyPeriods, eq(monthlyPeriods.id, expense.periodId))
      .where(and(...conditions));

    return { rows, total: count };
  }

  async getGroupPeriods(groupId: string) {
    return this.db
      .select({
        id: monthlyPeriods.id,
        year: monthlyPeriods.year,
        month: monthlyPeriods.month,
        status: monthlyPeriods.status,
      })
      .from(monthlyPeriods)
      .where(eq(monthlyPeriods.organizationId, groupId))
      .orderBy(desc(monthlyPeriods.year), desc(monthlyPeriods.month));
  }

  async getUserSplitsForExpenses(
    expenseIds: string[],
    currentMemberId: string,
  ) {
    if (expenseIds.length === 0) return [];
    return this.db
      .select({
        expenseId: expenseSplit.expenseId,
        splitAmount: expenseSplit.amount,
      })
      .from(expenseSplit)
      .where(
        and(
          eq(expenseSplit.memberId, currentMemberId),
          sql`${expenseSplit.expenseId} IN (${sql.join(
            expenseIds.map((id) => sql`${id}`),
            sql`, `,
          )})`,
        ),
      );
  }
}

export const groupRepo = new GroupRepo(db);
