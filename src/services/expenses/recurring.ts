import type { DbClientOrTransaction } from "@/lib/db/pg";
import { GroupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { RecurringRepo, recurringRepo } from "@/lib/db/pg/drizzle/recurring-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { Logger } from "@/lib/logger";
import type { ExpenseBody } from "@/types/expenses";
import { UserError } from "@/utils/errors/user-error";
import {
  getNextDate,
  getNextMonthStart,
  type RepeatFrequency,
} from "@/utils/expense/recurrence";
import { assertGroupMembers } from "./guards";
import { saveNewExpense, toDateString } from "./save-expense";

const logger = new Logger("RecurringExpenses");

/** Saves the schedule. The first expense itself is added by the caller. */
export async function startRepeating(
  tx: DbClientOrTransaction,
  groupId: string,
  userId: string,
  { date, ...values }: ExpenseBody,
  frequency: RepeatFrequency,
) {
  const me = await assertGroupMembers(new GroupRepo(tx), groupId, userId);
  const today = toDateString(new Date());
  const id = crypto.randomUUID();
  await new RecurringRepo(tx).create({
    id,
    organizationId: groupId,
    createdById: me.id,
    values,
    frequency,
    startDate: date,
    // An old start date doesn't fill in everything since then
    nextDate: getNextDate(date, frequency, date > today ? date : today),
  });
  return id;
}

/** The given day, or the start of the next open month. Null if that's not yet. */
async function findOpenDate(
  groupRepo: GroupRepo,
  groupId: string,
  dueDate: string,
  today: string,
) {
  for (let date = dueDate; date <= today; date = getNextMonthStart(date)) {
    const [year, month] = date.split("-").map(Number);
    const period = await groupRepo.getOrCreateMonthlyPeriod(
      groupId,
      year,
      month - 1,
    );
    // Locked, so the month can't be closed before the expense is saved
    const locked = await groupRepo.lockPeriod(groupId, period.id, "share");
    if (locked.status === "open") return date;
  }
  return null;
}

/**
 * Adds the group's repeating expenses that are due. Runs before balances or
 * expenses are read, so what people see is always complete.
 * shortcut: nothing is added until someone opens the app, add a daily job when
 * reminders or emails depend on it.
 */
export async function addDueExpenses(groupId: string) {
  const today = toDateString(new Date());
  try {
    if (!(await recurringRepo.hasDue(groupId, today))) return;

    await withTransaction(async (tx) => {
      const repo = new RecurringRepo(tx);
      const groupRepo = new GroupRepo(tx);
      const due = await repo.lockDue(groupId, today);
      const members = await groupRepo.getGroupMembers(groupId);

      for (const recurring of due) {
        const { id, values, frequency, startDate } = recurring;
        const creator = members.find((m) => m.id === recurring.createdById);
        let { nextDate } = recurring;
        try {
          while (nextDate <= today) {
            const date = await findOpenDate(groupRepo, groupId, nextDate, today);
            if (!date) break;
            await saveNewExpense(
              tx,
              groupId,
              creator?.userId ?? "",
              // Those set up before categories don't have one
              { ...values, date, category: values.category ?? "other" },
              id,
              { isAutomatic: true },
            );
            nextDate = getNextDate(startDate, frequency, nextDate);
          }
          await repo.update(id, { nextDate });
        } catch (error) {
          // Someone in it has left, so the split needs a person to decide
          if (!(error instanceof UserError)) throw error;
          await repo.update(id, { nextDate, pausedAt: new Date() });
        }
      }
    });
  } catch (error) {
    // The page still works without them, and the next visit tries again
    logger.error("Failed to add repeating expenses", error as Error);
  }
}
