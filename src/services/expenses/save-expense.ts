import type { DbClientOrTransaction } from "@/lib/db/pg";
import { ActivityLogRepo } from "@/lib/db/pg/drizzle/activity-log-repo";
import { ExpenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { GroupRepo } from "@/lib/db/pg/drizzle/group-repo";
import type { ActivityLogData } from "@/types/activity-log";
import type { ExpenseBody } from "@/types/expenses";
import { UserError } from "@/utils/errors/user-error";
import {
  calculateSplits,
  normalizeSplitsToTotal,
} from "@/utils/expense/split-calculator";
import { getCurrencyDecimals } from "@/utils/money";
import { expenseSchema } from "@/validation/expense-validation";
import { assertGroupMembers, assertOpenPeriod } from "./guards";

export const toDateString = (date: Date) => date.toISOString().slice(0, 10);

/** Validates the form values, whichever month they are for. */
export async function validateExpense(
  groupRepo: GroupRepo,
  groupId: string,
  userId: string,
  values: ExpenseBody,
  existingMemberIds: string[] = [],
) {
  const body = expenseSchema.parse(values);
  const me = await assertGroupMembers(
    groupRepo,
    groupId,
    userId,
    [body.paidById, ...body.participantIds],
    (id) => existingMemberIds.includes(id),
  );

  const group = await groupRepo.getById(groupId);
  const decimals = getCurrencyDecimals(group.currency);
  if (decimals === 0 && !Number.isInteger(body.amount)) {
    throw new UserError("Use a whole number for this currency.");
  }

  return { me, body, decimals };
}

/** Validates the form values and works out the rows to save. */
export async function prepareExpense(
  groupRepo: GroupRepo,
  groupId: string,
  userId: string,
  values: ExpenseBody,
  existingMemberIds: string[] = [],
) {
  const { me, body, decimals } = await validateExpense(
    groupRepo,
    groupId,
    userId,
    values,
    existingMemberIds,
  );

  const expenseDate = new Date(body.date);
  const period = await groupRepo.getOrCreateMonthlyPeriod(
    groupId,
    expenseDate.getUTCFullYear(),
    expenseDate.getUTCMonth(),
  );
  await assertOpenPeriod(groupRepo, groupId, period.id);

  const splits = normalizeSplitsToTotal(
    calculateSplits(
      body.amount,
      body.participantIds,
      body.splitMethod,
      body.customSplits,
    ),
    body.amount,
    decimals,
  );

  return {
    me,
    body,
    splits,
    row: {
      title: body.title,
      paidByUserId: body.paidById,
      amount: body.amount.toString(),
      expenseDate,
      periodId: period.id,
      note: body.note || null,
      category: body.category,
      splitType: body.splitMethod,
    },
    splitRows: (expenseId: string) =>
      splits.map((split) => ({
        id: crypto.randomUUID(),
        expenseId,
        memberId: split.memberId,
        amount: split.amount.toString(),
        percentage:
          body.splitMethod === "percentage"
            ? String(body.customSplits[split.memberId] ?? 0)
            : null,
        shares:
          body.splitMethod === "shares"
            ? (body.customSplits[split.memberId] ?? 0)
            : null,
      })),
  };
}

/** Adds an expense in the name of the given user. */
export async function saveNewExpense(
  tx: DbClientOrTransaction,
  groupId: string,
  userId: string,
  values: ExpenseBody,
  recurringExpenseId: string | null,
  log: Pick<ActivityLogData, "repeat" | "isAutomatic">,
) {
  const expenseRepo = new ExpenseRepo(tx);
  const { me, body, row, splitRows } = await prepareExpense(
    new GroupRepo(tx),
    groupId,
    userId,
    values,
  );

  const expense = await expenseRepo.create({
    ...row,
    id: crypto.randomUUID(),
    organizationId: groupId,
    recurringExpenseId,
    createdAt: new Date(),
  });
  await expenseRepo.createExpenseSplits(splitRows(expense.id));
  await new ActivityLogRepo(tx).add(groupId, me.id, {
    action: "expense_added",
    expenseId: expense.id,
    data: { title: body.title, amount: body.amount, ...log },
  });
}
