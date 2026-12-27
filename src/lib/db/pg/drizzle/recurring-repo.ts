import type { DbClientOrTransaction } from "@/lib/db/pg";
import db from "@/lib/db/pg";
import { and, asc, eq, isNull, lte } from "drizzle-orm";
import { group, recurringExpense } from "./schemas";

const isRunning = and(
  isNull(recurringExpense.stoppedAt),
  isNull(recurringExpense.pausedAt),
);

export class RecurringRepo {
  constructor(private readonly db: DbClientOrTransaction) {}

  async create(values: typeof recurringExpense.$inferInsert) {
    await this.db.insert(recurringExpense).values(values);
  }

  /** Everything that hasn't been stopped, including paused ones. */
  async list(groupId: string) {
    return this.db
      .select()
      .from(recurringExpense)
      .where(
        and(
          eq(recurringExpense.organizationId, groupId),
          isNull(recurringExpense.stoppedAt),
        ),
      )
      .orderBy(asc(recurringExpense.nextDate), asc(recurringExpense.id));
  }

  async listDueGroups(today: string) {
    const rows = await this.db
      .selectDistinct({ groupId: recurringExpense.organizationId })
      .from(recurringExpense)
      .innerJoin(group, eq(group.id, recurringExpense.organizationId))
      .where(
        and(
          lte(recurringExpense.nextDate, today),
          isNull(group.deletedAt),
          isRunning,
        ),
      );
    return rows.map((r) => r.groupId);
  }

  async hasDue(groupId: string, today: string) {
    const rows = await this.db
      .select({ id: recurringExpense.id })
      .from(recurringExpense)
      .where(
        and(
          eq(recurringExpense.organizationId, groupId),
          lte(recurringExpense.nextDate, today),
          isRunning,
        ),
      )
      .limit(1);
    return rows.length > 0;
  }

  /** A second request waits here, then no longer sees what the first one added. */
  async lockDue(groupId: string, today: string) {
    return this.db
      .select()
      .from(recurringExpense)
      .where(
        and(
          eq(recurringExpense.organizationId, groupId),
          lte(recurringExpense.nextDate, today),
          isRunning,
        ),
      )
      .orderBy(asc(recurringExpense.id))
      .for("update");
  }

  /** Undefined when it doesn't exist in this group or was stopped. */
  async lock(groupId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(recurringExpense)
      .where(
        and(
          eq(recurringExpense.id, id),
          eq(recurringExpense.organizationId, groupId),
          isNull(recurringExpense.stoppedAt),
        ),
      )
      .for("update");
    return row;
  }

  async update(
    id: string,
    values: Partial<
      Pick<
        typeof recurringExpense.$inferInsert,
        | "createdById"
        | "values"
        | "frequency"
        | "startDate"
        | "nextDate"
        | "pausedAt"
        | "stoppedAt"
      >
    >,
  ) {
    await this.db
      .update(recurringExpense)
      .set(values)
      .where(eq(recurringExpense.id, id));
  }
}

export const recurringRepo = new RecurringRepo(db);
