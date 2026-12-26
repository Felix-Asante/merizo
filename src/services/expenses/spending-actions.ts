"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { expenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { summarizeSpending } from "@/utils/expense/spending";
import { assertGroupMembers } from "./guards";
import { addDueExpenses } from "./recurring";

/** The given month (YYYY-MM), or this month when it isn't a real one. */
export async function getSpending(groupId: string, month?: string) {
  return withAuthenticatedUser(async (user) => {
    const me = await assertGroupMembers(groupRepo, groupId, user.id);
    await addDueExpenses(groupId);
    const [rows, group] = await Promise.all([
      expenseRepo.getSpendingRows(groupId, me.id),
      groupRepo.getById(groupId),
    ]);
    const current = new Date().toISOString().slice(0, 7);
    const isMonth = /^20\d\d-(0[1-9]|1[0-2])$/.test(month ?? "");

    return {
      currency: group.currency,
      ...summarizeSpending(rows, isMonth ? month! : current, current),
    };
  });
}
