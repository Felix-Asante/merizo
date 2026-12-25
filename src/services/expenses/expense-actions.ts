"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { ExpenseRepo, expenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { GroupRepo, groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import type { CreateExpenseBody } from "@/types/expenses";
import type { SettlementPageData } from "@/types/settlement";
import { calculateSplits, normalizeSplitsToTotal } from "@/utils/expense/split-calculator";
import { expenseSchema } from "@/validation/expense-validation";
import {
  manualSettlementSchema,
  type ManualSettlementFormValues,
} from "@/validation/settlement-validation";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";

export async function createExpense(createExpenseBody: CreateExpenseBody) {
  try {
    const body = expenseSchema.parse(createExpenseBody);

    const results = await withAuthenticatedUser(async (user) => {
      return withTransaction(async (tx) => {
        const expenseRepo = new ExpenseRepo(tx);
        const groupRepo = new GroupRepo(tx);

        await assertGroupMembers(groupRepo, createExpenseBody.groupId, user.id, [
          body.paidById,
          ...body.participantIds,
        ]);

        const expenseDate = new Date(body.date);

        const groupMonthlyPeriod = await groupRepo.getOrCreateMonthlyPeriod(
          createExpenseBody.groupId,
          expenseDate.getFullYear(),
          expenseDate.getMonth(),
        );

        if (groupMonthlyPeriod.status === "finalized") {
          throw new Error("Month already closed");
        }

        const newExpenseBody = {
          id: crypto.randomUUID(),
          title: body.title,
          organizationId: createExpenseBody.groupId,
          paidByUserId: body.paidById,
          amount: body.amount.toString(),
          expenseDate: expenseDate,
          periodId: groupMonthlyPeriod.id,
          note: body.note,
          splitType: body.splitMethod,
          createdAt: new Date(),
        };

        const splits = calculateSplits(
          body.amount,
          body.participantIds,
          body.splitMethod,
          body.customSplits,
        );
        const normalizedSplits = normalizeSplitsToTotal(
          splits,
          body.amount,
        );
        const newExpense = await expenseRepo.create(newExpenseBody);
        const expenseSplits = normalizedSplits.map((split) => ({
          id: crypto.randomUUID(),
          expenseId: newExpense.id,
          memberId: split.memberId,
          amount: split.amount.toString(),
        }));
        await expenseRepo.createExpenseSplits(expenseSplits);
        return newExpense;
      });
    });
    return { error: null, data: results };
  } catch (error) {
    console.log(error);
    return {
      error: new Error("something went wrong. Please try again."),
      data: null,
    };
  }
}

export async function getSettlementSuggestions(
  groupId: string,
): Promise<{ error: Error | null; data: SettlementPageData | null }> {
  try {
    const data = await withAuthenticatedUser(async (user) => {
      const activeMember = await groupRepo.getActiveMember(groupId, user.id);
      if (!activeMember) {
        throw new Error("You are not a member of this group");
      }

      const [groupMembers, periods, balances, history] = await Promise.all([
        groupRepo.getGroupMembers(groupId),
        expenseRepo.getUnsettledPeriods(groupId),
        expenseRepo.getMemberBalances(groupId),
        expenseRepo.getSettlementHistory(groupId),
      ]);

      return {
        currentUserMemberId: activeMember.id,
        members: groupMembers.map((m) => ({
          id: m.id,
          name: m.name,
          isCurrentUser: m.id === activeMember.id,
        })),
        periods,
        balances,
        settlements: history.map((h) => ({
          ...h,
          amount: Number(h.amount),
          createdAt: h.createdAt.toISOString(),
        })),
      };
    });

    return { error: null, data };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[getSettlementSuggestions]", error);
    return {
      error: new Error("something went wrong. Please try again."),
      data: null,
    };
  }
}

export async function recordSettlement(
  groupId: string,
  values: ManualSettlementFormValues,
): Promise<{ error: Error | null }> {
  try {
    const body = manualSettlementSchema.parse(values);

    await withAuthenticatedUser(async (user) => {
      return withTransaction(async (tx) => {
        const expenseRepo = new ExpenseRepo(tx);
        const groupRepo = new GroupRepo(tx);

        await assertGroupMembers(groupRepo, groupId, user.id, [
          body.fromId,
          body.toId,
        ]);

        const periods = await expenseRepo.getUnsettledPeriods(groupId);
        if (!periods.some((p) => p.id === body.periodId)) {
          throw new Error("Period is not open in this group");
        }

        await expenseRepo.createSettlement(
          body.periodId,
          [
            {
              fromMemberId: body.fromId,
              toMemberId: body.toId,
              amount: body.amount.toString(),
            },
          ],
          { note: body.note, settledOn: body.date },
        );
      });
    });

    revalidatePath("/settle");
    return { error: null };
  } catch (error) {
    console.error("[recordSettlement]", error);
    return {
      error: new Error("something went wrong. Please try again."),
    };
  }
}

/** Throws unless the user and every given member belong to the group. */
async function assertGroupMembers(
  groupRepo: GroupRepo,
  groupId: string,
  userId: string,
  memberIds: string[],
) {
  const members = await groupRepo.getGroupMembers(groupId);
  if (!members.some((m) => m.userId === userId)) {
    throw new Error("Forbidden: You are not a member of this group");
  }
  const groupMemberIds = new Set(members.map((m) => m.id));
  if (!memberIds.every((id) => groupMemberIds.has(id))) {
    throw new Error("Forbidden: Not everyone is a member of this group");
  }
}
