"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { ActivityLogRepo } from "@/lib/db/pg/drizzle/activity-log-repo";
import { GroupRepo, groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { RecurringRepo, recurringRepo } from "@/lib/db/pg/drizzle/recurring-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { Logger } from "@/lib/logger";
import type { ExpenseBody, ExpenseFormData } from "@/types/expenses";
import { getUserErrorMessage, UserError } from "@/utils/errors/user-error";
import { diffExpense } from "@/utils/expense/diff-expense";
import {
  calculateSplits,
  normalizeSplitsToTotal,
} from "@/utils/expense/split-calculator";
import { isGroupAdmin } from "@/utils/group/permissions";
import { getCurrencyDecimals } from "@/utils/money";
import { revalidatePath } from "next/cache";
import { assertGroupMembers } from "./guards";
import { addDueExpenses } from "./recurring";
import { toDateString, validateExpense } from "./save-expense";

const logger = new Logger("RecurringActions");

/** Same rule as for expenses: admins only step in when that person has left. */
function canManage(
  recurring: { createdById: string },
  members: { id: string; leftAt: Date | null }[],
  me: { id: string; role: string },
) {
  const hasLeft = !!members.find((m) => m.id === recurring.createdById)?.leftAt;
  return recurring.createdById === me.id || (hasLeft && isGroupAdmin(me.role));
}

function getSplits(
  values: Omit<ExpenseBody, "date" | "category">,
  decimals: number,
) {
  const { amount, participantIds, splitMethod, customSplits } = values;
  return normalizeSplitsToTotal(
    calculateSplits(amount, participantIds, splitMethod, customSplits),
    amount,
    decimals,
  );
}

export async function getRecurringExpenses(groupId: string) {
  return withAuthenticatedUser(async (user) => {
    const me = await assertGroupMembers(groupRepo, groupId, user.id);
    await addDueExpenses(groupId);
    const [recurring, members, group] = await Promise.all([
      recurringRepo.list(groupId),
      groupRepo.getGroupMembers(groupId),
      groupRepo.getById(groupId),
    ]);
    const getName = (id: string) =>
      members.find((m) => m.id === id)?.name ?? "Unknown";

    return {
      currency: group.currency,
      items: recurring.map((r) => ({
        myShare:
          getSplits(r.values, getCurrencyDecimals(group.currency)).find(
            (s) => s.memberId === me.id,
          )?.amount ?? 0,
        people: r.values.participantIds.map(getName),
        id: r.id,
        title: r.values.title,
        amount: r.values.amount,
        frequency: r.frequency,
        nextDate: r.nextDate,
        isPaused: !!r.pausedAt,
        payer: getName(r.values.paidById),
        isPaidByMe: r.values.paidById === me.id,
        addedBy: getName(r.createdById),
        canManage: canManage(r, members, me),
      })),
    };
  });
}

/** Data for the edit form. Null when it's gone or someone else's. */
export async function getRecurringFormData(
  groupId: string,
  recurringId: string,
): Promise<ExpenseFormData | null> {
  return withAuthenticatedUser(async (user) => {
    const me = await assertGroupMembers(groupRepo, groupId, user.id);
    // First, so the next date in the form is still ahead
    await addDueExpenses(groupId);
    const [list, allMembers] = await Promise.all([
      recurringRepo.list(groupId),
      groupRepo.getGroupMembers(groupId),
    ]);
    const recurring = list.find((r) => r.id === recurringId);
    if (!recurring || !canManage(recurring, allMembers, me)) return null;

    const { values, frequency, nextDate } = recurring;
    const members = allMembers.filter((m) => !m.leftAt);
    const isMember = (id: string) => members.some((m) => m.id === id);

    return {
      groupId,
      currentMemberId: me.id,
      members: members.map((m) => ({ id: m.id, userId: m.userId, name: m.name })),
      expense: {
        id: recurringId,
        isRecurring: true,
        values: {
          ...values,
          category: values.category ?? undefined,
          date: nextDate,
          repeat: frequency,
          // Whoever left is taken out, and a new payer has to be chosen
          paidById: isMember(values.paidById) ? values.paidById : "",
          participantIds: values.participantIds.filter(isMember),
          customSplits: Object.fromEntries(
            Object.entries(values.customSplits).filter(([id]) => isMember(id)),
          ),
        },
      },
    };
  });
}

/** Changes what is added from now on, and starts it again if it was paused. */
export async function updateRecurringExpense(
  groupId: string,
  recurringId: string,
  formValues: ExpenseBody,
): Promise<{ error: string | null }> {
  try {
    await withAuthenticatedUser((user) =>
      withTransaction(async (tx) => {
        const groupRepo = new GroupRepo(tx);
        const repo = new RecurringRepo(tx);
        const { me, body, decimals } = await validateExpense(
          groupRepo,
          groupId,
          user.id,
          formValues,
        );
        const before = await repo.lock(groupId, recurringId);
        if (!before) throw new UserError("This was already stopped.");
        const members = await groupRepo.getGroupMembers(groupId);
        if (!canManage(before, members, me)) {
          throw new UserError("Only the person who added this can change it.");
        }

        const { date, repeat, ...values } = body;
        if (!repeat) throw new UserError("Choose how often it repeats.");
        // Also stops an outdated form from adding the same date twice
        if (date !== before.nextDate && date <= toDateString(new Date())) {
          throw new UserError("Choose a next date after today.");
        }

        const changes = diffExpense(
          {
            ...before.values,
            date: before.nextDate,
            note: before.values.note ?? null,
            category: before.values.category ?? null,
            splits: getSplits(before.values, decimals),
          },
          {
            ...values,
            date,
            note: values.note ?? null,
            splits: getSplits(values, decimals),
          },
        );
        if (repeat !== before.frequency) {
          changes.push({ field: "repeat", from: before.frequency, to: repeat });
        }

        const isSameSchedule =
          date === before.nextDate && repeat === before.frequency;
        await repo.update(recurringId, {
          values,
          frequency: repeat,
          nextDate: date,
          // Kept when it can be, so the 31st comes back after a shorter month
          startDate: isSameSchedule ? before.startDate : date,
          pausedAt: null,
          // An admin takes over from someone who left, or it would pause again
          createdById: me.id,
        });
        if (changes.length > 0) {
          await new ActivityLogRepo(tx).add(groupId, me.id, {
            action: "recurring_edited",
            data: { title: before.values.title, changes },
          });
        }
      }),
    );
    revalidatePath("/", "layout");
    return { error: null };
  } catch (error) {
    logger.error("Failed to update a repeating expense", error as Error);
    return { error: getUserErrorMessage(error) };
  }
}

export async function stopRecurringExpense(
  groupId: string,
  recurringId: string,
): Promise<{ error: string | null }> {
  try {
    await withAuthenticatedUser((user) =>
      withTransaction(async (tx) => {
        const groupRepo = new GroupRepo(tx);
        const repo = new RecurringRepo(tx);
        const me = await assertGroupMembers(groupRepo, groupId, user.id);
        const recurring = await repo.lock(groupId, recurringId);
        if (!recurring) throw new UserError("This was already stopped.");
        const members = await groupRepo.getGroupMembers(groupId);
        if (!canManage(recurring, members, me)) {
          throw new UserError("Only the person who added this can stop it.");
        }

        await repo.update(recurringId, { stoppedAt: new Date() });
        await new ActivityLogRepo(tx).add(groupId, me.id, {
          action: "recurring_stopped",
          data: { title: recurring.values.title },
        });
      }),
    );
    revalidatePath("/", "layout");
    return { error: null };
  } catch (error) {
    logger.error("Failed to stop a repeating expense", error as Error);
    return { error: getUserErrorMessage(error) };
  }
}
