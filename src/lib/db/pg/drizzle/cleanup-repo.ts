import type { DbClientOrTransaction } from "@/lib/db/pg";
import { and, eq, inArray, like, lt, notExists, or } from "drizzle-orm";
import {
  activityLog,
  expense,
  group,
  invitation,
  member,
  monthlyPeriods,
  recurringExpense,
  session,
  settlements,
  user,
  verification,
} from "./schemas";

/** The privacy policy promises this number. */
export const DAYS_UNTIL_ERASED = 30;

export class CleanupRepo {
  constructor(private readonly db: DbClientOrTransaction) {}

  /** Erases for good what was deleted long enough ago. Can't be undone. */
  async eraseOldData(now: Date) {
    const cutoff = new Date(now);
    cutoff.setUTCDate(cutoff.getUTCDate() - DAYS_UNTIL_ERASED);

    const oldGroups = this.db
      .select({ id: group.id })
      .from(group)
      .where(lt(group.deletedAt, cutoff));
    const oldPeriods = this.db
      .select({ id: monthlyPeriods.id })
      .from(monthlyPeriods)
      .where(inArray(monthlyPeriods.organizationId, oldGroups));
    const oldExpenses = this.db
      .select({ id: expense.id })
      .from(expense)
      .where(lt(expense.deletedAt, cutoff));

    // What points at members goes first, or the database refuses to delete them.
    // The history of an erased expense holds its title and amounts too
    await this.db
      .delete(activityLog)
      .where(
        or(
          inArray(activityLog.organizationId, oldGroups),
          inArray(activityLog.expenseId, oldExpenses),
        ),
      );
    const expenses = await this.db
      .delete(expense)
      .where(
        or(
          inArray(expense.organizationId, oldGroups),
          lt(expense.deletedAt, cutoff),
        ),
      )
      .returning({ id: expense.id });
    const payments = await this.db
      .delete(settlements)
      .where(
        or(
          inArray(settlements.periodId, oldPeriods),
          lt(settlements.deletedAt, cutoff),
        ),
      )
      .returning({ id: settlements.id });
    await this.db
      .delete(recurringExpense)
      .where(inArray(recurringExpense.organizationId, oldGroups));
    await this.db
      .delete(monthlyPeriods)
      .where(inArray(monthlyPeriods.organizationId, oldGroups));
    const groups = await this.db
      .delete(group)
      .where(lt(group.deletedAt, cutoff))
      .returning({ id: group.id });

    // Stopped repeating expenses that nothing points at anymore
    await this.db.delete(recurringExpense).where(
      and(
        lt(recurringExpense.stoppedAt, cutoff),
        notExists(
          this.db
            .select({ id: expense.id })
            .from(expense)
            .where(eq(expense.recurringExpenseId, recurringExpense.id)),
        ),
      ),
    );
    // Names of people without an account, whose group is gone
    await this.db.delete(user).where(
      and(
        like(user.email, "%@guest.invalid"),
        notExists(
          this.db
            .select({ id: member.id })
            .from(member)
            .where(eq(member.userId, user.id)),
        ),
      ),
    );

    await this.db.delete(invitation).where(lt(invitation.expiresAt, cutoff));
    // These hold IP addresses and emails
    await this.db.delete(session).where(lt(session.expiresAt, now));
    await this.db.delete(verification).where(lt(verification.expiresAt, now));

    return {
      groups: groups.length,
      expenses: expenses.length,
      payments: payments.length,
    };
  }
}
