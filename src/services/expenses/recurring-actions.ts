"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { ActivityLogRepo } from "@/lib/db/pg/drizzle/activity-log-repo";
import { GroupRepo, groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { RecurringRepo, recurringRepo } from "@/lib/db/pg/drizzle/recurring-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { Logger } from "@/lib/logger";
import type { ExpenseBody } from "@/types/expenses";
import { getUserErrorMessage, UserError } from "@/utils/errors/user-error";
import {
  calculateSplits,
  normalizeSplitsToTotal,
} from "@/utils/expense/split-calculator";
import { isGroupAdmin } from "@/utils/group/permissions";
import { getCurrencyDecimals } from "@/utils/money";
import { revalidatePath } from "next/cache";
import { assertGroupMembers } from "./guards";
import { addDueExpenses } from "./recurring";

const logger = new Logger("RecurringActions");

/** Same rule as for expenses: admins only step in when that person has left. */
function canStop(
  recurring: { createdById: string },
  members: { id: string; leftAt: Date | null }[],
  me: { id: string; role: string },
) {
  const hasLeft = !!members.find((m) => m.id === recurring.createdById)?.leftAt;
  return recurring.createdById === me.id || (hasLeft && isGroupAdmin(me.role));
}

function getShare(
  values: Omit<ExpenseBody, "date" | "category">,
  memberId: string,
  currency: string,
) {
  const { amount, participantIds, splitMethod, customSplits } = values;
  return (
    normalizeSplitsToTotal(
      calculateSplits(amount, participantIds, splitMethod, customSplits),
      amount,
      getCurrencyDecimals(currency),
    ).find((s) => s.memberId === memberId)?.amount ?? 0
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
        myShare: getShare(r.values, me.id, group.currency),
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
        canStop: canStop(r, members, me),
      })),
    };
  });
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
        if (!canStop(recurring, members, me)) {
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
