"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import type { DbClientOrTransaction } from "@/lib/db/pg";
import {
  ActivityLogRepo,
  activityLogRepo,
} from "@/lib/db/pg/drizzle/activity-log-repo";
import { ExpenseRepo, expenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { GroupRepo, groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { recurringRepo } from "@/lib/db/pg/drizzle/recurring-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { Logger } from "@/lib/logger";
import { checkLimit } from "@/services/auth/rate-limit";
import type {
  ExpenseBody,
  ExpenseDetails,
  ExpenseFormData,
} from "@/types/expenses";
import type { SettlementPageData } from "@/types/settlement";
import { getUserErrorMessage, UserError } from "@/utils/errors/user-error";
import { diffExpense } from "@/utils/expense/diff-expense";
import { expenseSchema } from "@/validation/expense-validation";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import {
  assertGroupMembers,
  assertOpenPeriod,
  canManageExpense,
} from "./guards";
import { addDueExpenses, startRepeating } from "./recurring";
import { prepareExpense, saveNewExpense, toDateString } from "./save-expense";
import { isGroupAdmin } from "@/utils/group/permissions";

const logger = new Logger("ExpenseActions");

async function lockOwnExpense(
  tx: DbClientOrTransaction,
  groupId: string,
  expenseId: string,
  userId: string,
) {
  const groupRepo = new GroupRepo(tx);
  const me = await assertGroupMembers(groupRepo, groupId, userId);
  const expense = await new ExpenseRepo(tx).lockExpense(groupId, expenseId);
  if (!expense) throw new UserError("This expense was deleted.");
  const { allowed } = await canManageExpense(
    new ActivityLogRepo(tx),
    await groupRepo.getGroupMembers(groupId),
    expense,
    me,
  );
  if (!allowed) {
    throw new UserError("Only the person who added this expense can change it.");
  }
  return expense;
}

export async function createExpense(
  groupId: string,
  values: ExpenseBody,
): Promise<{ error: string | null }> {
  try {
    await withAuthenticatedUser(async (user) => {
      const { repeat, ...body } = expenseSchema.parse(values);
      await checkLimit("create-expense", user.id);
      await withTransaction(async (tx) => {
        const recurringId = repeat
          ? await startRepeating(tx, groupId, user.id, body, repeat)
          : null;
        await saveNewExpense(tx, groupId, user.id, body, recurringId, {
          repeat: repeat ?? undefined,
        });
      });
    });
    revalidatePath("/", "layout");
    return { error: null };
  } catch (error) {
    logger.error("Failed to create expense", error as Error);
    return { error: getUserErrorMessage(error) };
  }
}

export async function updateExpense(
  groupId: string,
  expenseId: string,
  values: ExpenseBody,
): Promise<{ error: string | null }> {
  try {
    await withAuthenticatedUser((user) =>
      withTransaction(async (tx) => {
        const expenseRepo = new ExpenseRepo(tx);
        const groupRepo = new GroupRepo(tx);

        const before = await lockOwnExpense(tx, groupId, expenseId, user.id);
        await assertOpenPeriod(groupRepo, groupId, before.periodId);
        const beforeSplits = await expenseRepo.getSplits(expenseId);

        const { me, body, amount, row, splits, splitRows } = await prepareExpense(
          groupRepo,
          groupId,
          user.id,
          values,
          [before.paidByUserId, ...beforeSplits.map((s) => s.memberId)],
        );

        const changes = diffExpense(
          {
            title: before.title,
            amount: Number(before.amount),
            date: toDateString(before.expenseDate),
            note: before.note,
            category: before.category,
            paidById: before.paidByUserId,
            splits: beforeSplits.map((s) => ({
              memberId: s.memberId,
              amount: Number(s.amount),
            })),
          },
          {
            title: body.title,
            amount,
            date: body.date,
            note: row.note,
            category: row.category,
            paidById: body.paidById,
            splits,
          },
        );

        await expenseRepo.update(expenseId, row);
        await expenseRepo.deleteSplits(expenseId);
        await expenseRepo.createExpenseSplits(splitRows(expenseId));
        if (changes.length > 0) {
          await new ActivityLogRepo(tx).add(groupId, me.id, {
            action: "expense_edited",
            expenseId,
            data: { title: before.title, changes },
          });
        }
      }),
    );
    revalidatePath("/", "layout");
    return { error: null };
  } catch (error) {
    logger.error("Failed to update expense", error as Error);
    return { error: getUserErrorMessage(error) };
  }
}

export async function deleteExpense(
  groupId: string,
  expenseId: string,
): Promise<{ error: string | null }> {
  try {
    await withAuthenticatedUser((user) =>
      withTransaction(async (tx) => {
        const expenseRepo = new ExpenseRepo(tx);
        const groupRepo = new GroupRepo(tx);

        const me = await assertGroupMembers(groupRepo, groupId, user.id);
        const expense = await lockOwnExpense(tx, groupId, expenseId, user.id);
        await assertOpenPeriod(groupRepo, groupId, expense.periodId);

        await expenseRepo.softDelete(expenseId);
        await new ActivityLogRepo(tx).add(groupId, me.id, {
          action: "expense_deleted",
          expenseId,
          data: { title: expense.title, amount: Number(expense.amount) },
        });
      }),
    );
    revalidatePath("/", "layout");
    return { error: null };
  } catch (error) {
    logger.error("Failed to delete expense", error as Error);
    return { error: getUserErrorMessage(error) };
  }
}

/** Null when the expense doesn't exist in this group. */
export async function getExpenseDetails(
  groupId: string,
  expenseId: string,
): Promise<ExpenseDetails | null> {
  return withAuthenticatedUser(async (user) => {
    const me = await assertGroupMembers(groupRepo, groupId, user.id);
    const expense = await expenseRepo.getExpense(groupId, expenseId);
    if (!expense) return null;

    const [splits, members, group, history, recurring] = await Promise.all([
      expenseRepo.getSplits(expenseId),
      groupRepo.getGroupMembers(groupId),
      groupRepo.getById(groupId),
      activityLogRepo.listForExpense(groupId, expenseId),
      expense.recurringExpenseId ? recurringRepo.list(groupId) : [],
    ]);
    const repeats = recurring.find((r) => r.id === expense.recurringExpenseId);
    const { creatorId, allowed } = await canManageExpense(
      activityLogRepo,
      members,
      expense,
      me,
    );

    return {
      id: expense.id,
      title: expense.title,
      note: expense.note,
      category: expense.category,
      amount: Number(expense.amount),
      date: toDateString(expense.expenseDate),
      paidById: expense.paidByUserId,
      splits: splits.map((s) => ({
        memberId: s.memberId,
        amount: Number(s.amount),
      })),
      original: expense.originalCurrency
        ? {
            amount: Number(expense.originalAmount),
            currency: expense.originalCurrency,
            rate: Number(expense.exchangeRate),
          }
        : null,
      isClosed: expense.periodStatus === "finalized",
      canManage: allowed,
      addedById: creatorId,
      currency: group.currency,
      repeats: repeats
        ? {
            frequency: repeats.frequency,
            nextDate: repeats.nextDate,
            isPaused: !!repeats.pausedAt,
          }
        : null,
      currentMemberId: me.id,
      members: members.map((m) => ({ id: m.id, name: m.name })),
      history,
    };
  });
}

/** Data for the add form, or the edit form when an expense is given. */
export async function getExpenseFormData(
  groupId: string,
  expenseId?: string,
): Promise<ExpenseFormData | null> {
  return withAuthenticatedUser(async (user) => {
    const me = await assertGroupMembers(groupRepo, groupId, user.id);
    const [allMembers, rates] = await Promise.all([
      groupRepo.getGroupMembers(groupId),
      expenseRepo.getLastRates(groupId),
    ]);
    const pick = (keep: (id: string) => boolean) =>
      allMembers
        .filter((m) => !m.leftAt || keep(m.id))
        .map((m) => ({ id: m.id, userId: m.userId, name: m.name }));

    if (!expenseId) {
      return {
        groupId,
        currentMemberId: me.id,
        members: pick(() => false),
        rates,
        expense: null,
      };
    }

    const expense = await expenseRepo.getExpense(groupId, expenseId);
    if (!expense || expense.periodStatus === "finalized") return null;
    const { allowed } = await canManageExpense(
      activityLogRepo,
      allMembers,
      expense,
      me,
    );
    if (!allowed) return null;
    const splits = await expenseRepo.getSplits(expenseId);

    const hasPercentages = splits.every((s) => s.percentage !== null);
    // Percentages weren't always stored, so older splits open as exact amounts
    const splitMethod =
      expense.splitType === "equal"
        ? "equal"
        : expense.splitType === "percentage" && hasPercentages
          ? "percentage"
          : expense.splitType === "shares"
            ? "shares"
            : "exact";

    return {
      groupId,
      currentMemberId: me.id,
      members: pick(
        (id) =>
          id === expense.paidByUserId || splits.some((s) => s.memberId === id),
      ),
      rates,
      expense: {
        id: expense.id,
        values: {
          title: expense.title,
          amount: Number(expense.originalAmount ?? expense.amount),
          currency: expense.originalCurrency,
          exchangeRate: expense.exchangeRate
            ? Number(expense.exchangeRate)
            : null,
          date: toDateString(expense.expenseDate),
          note: expense.note ?? "",
          category: expense.category ?? undefined,
          paidById: expense.paidByUserId,
          participantIds: splits.map((s) => s.memberId),
          splitMethod,
          customSplits:
            splitMethod === "equal"
              ? {}
              : Object.fromEntries(
                  splits.map((s) => [
                    s.memberId,
                    Number(
                      splitMethod === "percentage"
                        ? s.percentage
                        : splitMethod === "shares"
                          ? s.shares
                          : (s.originalAmount ?? s.amount),
                    ),
                  ]),
                ),
        },
      },
    };
  });
}

export async function getSettlementSuggestions(
  groupId: string,
): Promise<{ error: string | null; data: SettlementPageData | null }> {
  try {
    const data = await withAuthenticatedUser(async (user) => {
      const activeMember = await groupRepo.getActiveMember(groupId, user.id);
      if (!activeMember) {
        throw new UserError("You are not a member of this group.");
      }
      await addDueExpenses(groupId);

      const [groupMembers, periods, balances, history] = await Promise.all([
        groupRepo.getGroupMembers(groupId),
        groupRepo.getGroupPeriods(groupId),
        expenseRepo.getMemberBalances(groupId),
        expenseRepo.getSettlementHistory(groupId),
      ]);

      return {
        currentUserMemberId: activeMember.id,
        isAdmin: isGroupAdmin(activeMember.role),
        members: groupMembers.map((m) => ({
          id: m.id,
          name: m.name,
          isCurrentUser: m.id === activeMember.id,
          hasLeft: !!m.leftAt,
          isGuest: m.isGuest,
        })),
        periods: periods.filter((p) => p.status === "open"),
        closedPeriods: periods.filter((p) => p.status === "finalized"),
        balances,
        settlements: history,
      };
    });

    return { error: null, data };
  } catch (error) {
    unstable_rethrow(error);
    logger.error("Failed to load settlements", error as Error);
    return { error: getUserErrorMessage(error), data: null };
  }
}
