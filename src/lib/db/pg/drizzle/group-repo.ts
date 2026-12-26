import type { DbClientOrTransaction } from "@/lib/db/pg";
import type { ActivityItem } from "@/types/expenses";
import {
  eq,
  and,
  or,
  gt,
  sql,
  desc,
  inArray,
  isNotNull,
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
  settlementItems,
  settlements,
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
        type: group.type,
        inviteCode: group.inviteCode,
        memberCount:
          sql<number>`(SELECT COUNT(*)::int FROM ${member} WHERE ${member.organizationId} = ${group.id} AND ${member.leftAt} IS NULL)`.as(
            "member_count",
          ),
      })
      .from(group)
      .innerJoin(member, eq(group.id, member.organizationId))
      .where(and(eq(member.userId, userId), isNull(member.leftAt)))
      .groupBy(group.id, group.name, group.slug, group.logo, group.type, group.inviteCode)
      .orderBy(group.name);

    return groups;
  }

  async getGroupByInviteCode(inviteCode: string) {
    const groupData = await this.db
      .select()
      .from(group)
      .where(and(eq(group.inviteCode, inviteCode), isNull(group.deletedAt)));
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
        isGuest: member.isGuest,
        createdAt: member.createdAt,
        leftAt: member.leftAt,
      })
      .from(member)
      .innerJoin(user, eq(member.userId, user.id))
      .where(eq(member.organizationId, groupId))
      .orderBy(member.createdAt);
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
        status: invitation.status,
        isPersonal: isNotNull(invitation.tokenHash).mapWith(Boolean),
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

  async lockOpenPeriods(groupId: string) {
    return this.db
      .select()
      .from(monthlyPeriods)
      .where(
        and(
          eq(monthlyPeriods.organizationId, groupId),
          eq(monthlyPeriods.status, "open"),
        ),
      )
      .orderBy(monthlyPeriods.id)
      .for("update");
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
      .where(and(eq(group.id, groupId), isNull(group.deletedAt)));
    return groupData[0];
  }

  /** Expenses and settlements together, newest first. */
  async getActivityFeed(
    groupId: string,
    currentMemberId: string,
    {
      memberId,
      periodId,
      search,
      limit,
      offset = 0,
      orderBy = "date",
    }: {
      memberId?: string;
      periodId?: string;
      search?: string;
      limit: number;
      offset?: number;
      /** When it happened, or when it was entered. */
      orderBy?: "date" | "created";
    },
  ) {
    const expenseFilters = [
      sql`e.organization_id = ${groupId}`,
      sql`e.deleted_at IS NULL`,
    ];
    const settlementFilters = [
      sql`p.organization_id = ${groupId}`,
      sql`st.deleted_at IS NULL`,
    ];
    if (memberId) {
      expenseFilters.push(sql`e.paid_by_user_id = ${memberId}`);
      settlementFilters.push(
        sql`${memberId} IN (i.from_member_id, i.to_member_id)`,
      );
    }
    if (periodId) {
      expenseFilters.push(sql`e.period_id = ${periodId}`);
      settlementFilters.push(sql`p.id = ${periodId}`);
    }
    if (search) {
      expenseFilters.push(sql`strpos(lower(e.title), lower(${search})) > 0`);
      settlementFilters.push(sql`strpos(lower(st.note), lower(${search})) > 0`);
    }

    const { rows } = await this.db.execute<{
      id: string;
      kind: "expense" | "settlement";
      title: string | null;
      amount: string;
      date: string;
      from_id: string;
      from_name: string;
      to_id: string | null;
      to_name: string | null;
      my_share: string;
      total: number;
    }>(sql`
      WITH feed AS (
        SELECT e.id, 'expense' AS kind, e.title, e.amount,
          to_char(e.expense_date, 'YYYY-MM-DD') AS date, e.created_at,
          e.paid_by_user_id AS from_id, NULL::text AS to_id,
          COALESCE((
            SELECT s.amount FROM ${expenseSplit} s
            WHERE s.expense_id = e.id AND s.member_id = ${currentMemberId}
          ), 0) AS my_share
        FROM ${expense} e
        WHERE ${sql.join(expenseFilters, sql` AND `)}
        UNION ALL
        SELECT i.id, 'settlement', st.note, i.amount,
          to_char(COALESCE(st.settled_on, st.created_at::date), 'YYYY-MM-DD'),
          st.created_at, i.from_member_id, i.to_member_id, 0
        FROM ${settlementItems} i
        JOIN ${settlements} st ON st.id = i.settlement_id
        JOIN ${monthlyPeriods} p ON p.id = st.period_id
        WHERE ${sql.join(settlementFilters, sql` AND `)}
      )
      SELECT feed.*, fu.name AS from_name, tu.name AS to_name,
        (COUNT(*) OVER ())::int AS total
      FROM feed
      JOIN ${member} fm ON fm.id = feed.from_id
      JOIN ${user} fu ON fu.id = fm.user_id
      LEFT JOIN ${member} tm ON tm.id = feed.to_id
      LEFT JOIN ${user} tu ON tu.id = tm.user_id
      ORDER BY ${orderBy === "date" ? sql`feed.date DESC, ` : sql``}
        feed.created_at DESC, feed.id
      LIMIT ${limit} OFFSET ${offset}
    `);

    return {
      total: rows[0]?.total ?? 0,
      items: rows.map(
        (r): ActivityItem => ({
          id: r.id,
          kind: r.kind,
          title: r.title,
          amount: Number(r.amount),
          date: r.date,
          from: { id: r.from_id, name: r.from_name },
          to: r.to_id ? { id: r.to_id, name: r.to_name ?? "" } : null,
          myShare: Number(r.my_share),
        }),
      ),
    };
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
}

export const groupRepo = new GroupRepo(db);
