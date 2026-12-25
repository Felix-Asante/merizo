import type { DbClientOrTransaction } from "@/lib/db/pg";
import db from "@/lib/db/pg";
import type { ActivityLogEntry } from "@/types/activity-log";
import { and, desc, eq } from "drizzle-orm";
import { activityLog } from "./schemas";

const entry = {
  id: activityLog.id,
  actorId: activityLog.actorId,
  action: activityLog.action,
  data: activityLog.data,
  createdAt: activityLog.createdAt,
};

export class ActivityLogRepo {
  constructor(private readonly db: DbClientOrTransaction) {}

  async add(
    groupId: string,
    actorId: string,
    log: Pick<ActivityLogEntry, "action" | "data"> & { expenseId?: string },
  ) {
    await this.db.insert(activityLog).values({
      id: crypto.randomUUID(),
      organizationId: groupId,
      actorId,
      ...log,
      createdAt: new Date(),
    });
  }

  async getExpenseCreatorId(groupId: string, expenseId: string) {
    const [row] = await this.db
      .select({ actorId: activityLog.actorId })
      .from(activityLog)
      .where(
        and(
          eq(activityLog.organizationId, groupId),
          eq(activityLog.expenseId, expenseId),
          eq(activityLog.action, "expense_added"),
        ),
      );
    return row?.actorId;
  }

  async list(groupId: string, limit: number, offset: number) {
    return this.db
      .select(entry)
      .from(activityLog)
      .where(eq(activityLog.organizationId, groupId))
      .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
      .limit(limit)
      .offset(offset);
  }

  async listForExpense(groupId: string, expenseId: string) {
    return this.db
      .select(entry)
      .from(activityLog)
      .where(
        and(
          eq(activityLog.organizationId, groupId),
          eq(activityLog.expenseId, expenseId),
        ),
      )
      .orderBy(desc(activityLog.createdAt));
  }
}

export const activityLogRepo = new ActivityLogRepo(db);
