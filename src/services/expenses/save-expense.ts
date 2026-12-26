import type { DbClientOrTransaction } from "@/lib/db/pg";
import { ActivityLogRepo } from "@/lib/db/pg/drizzle/activity-log-repo";
import { ExpenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { GroupRepo } from "@/lib/db/pg/drizzle/group-repo";
import type { ActivityLogData } from "@/types/activity-log";
import type { ExpenseBody } from "@/types/expenses";
import { UserError } from "@/utils/errors/user-error";
import { getGroupAmounts } from "@/utils/expense/split-calculator";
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
  const parsed = expenseSchema.parse(values);
  const me = await assertGroupMembers(
    groupRepo,
    groupId,
    userId,
    [parsed.paidById, ...parsed.participantIds],
    (id) => existingMemberIds.includes(id),
  );

  const group = await groupRepo.getById(groupId);
  const isForeign = !!parsed.currency && parsed.currency !== group.currency;
  const body = {
    ...parsed,
    currency: isForeign ? parsed.currency : null,
    exchangeRate: isForeign ? parsed.exchangeRate : null,
  };
  if (
    getCurrencyDecimals(body.currency ?? group.currency) === 0 &&
    !Number.isInteger(body.amount)
  ) {
    throw new UserError("Use a whole number for this currency.");
  }
  const decimals = getCurrencyDecimals(group.currency);
  if (getGroupAmounts(body, decimals).amount <= 0) {
    throw new UserError(
      "That comes to nothing in your group's currency. Check the exchange rate.",
    );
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

  const { amount, splits } = getGroupAmounts(body, decimals);

  return {
    me,
    body,
    amount,
    splits,
    row: {
      title: body.title,
      paidByUserId: body.paidById,
      amount: amount.toString(),
      originalAmount: body.currency ? body.amount.toString() : null,
      originalCurrency: body.currency ?? null,
      exchangeRate: body.exchangeRate?.toString() ?? null,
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
        originalAmount:
          body.currency && body.splitMethod === "exact"
            ? String(body.customSplits[split.memberId] ?? 0)
            : null,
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
  const { me, body, amount, row, splitRows } = await prepareExpense(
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
    data: { title: body.title, amount, ...log },
  });
}
