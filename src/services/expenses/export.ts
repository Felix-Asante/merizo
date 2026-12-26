import { getCategoryLabel } from "@/config/constants";
import { withAuthenticatedUser } from "@/lib/auth/server";
import { expenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { buildGroupSheet, type SheetEntry } from "@/utils/expense/group-sheet";
import { describeOriginal, getCurrencyDecimals } from "@/utils/money";
import writeExcelFile from "write-excel-file/node";
import { assertGroupMembers } from "./guards";
import { addDueExpenses } from "./recurring";
import { toDateString } from "./save-expense";

/** Every expense and payment of the group, oldest first. */
export async function getGroupSpreadsheet(groupId: string) {
  return withAuthenticatedUser(async (user) => {
    await assertGroupMembers(groupRepo, groupId, user.id);
    await addDueExpenses(groupId);
    const [group, members, expenses, splits, payments] = await Promise.all([
      groupRepo.getById(groupId),
      groupRepo.getGroupMembers(groupId),
      expenseRepo.listExpenses(groupId),
      expenseRepo.listSplits(groupId),
      expenseRepo.getSettlementHistory(groupId),
    ]);
    const getName = (id: string) =>
      members.find((m) => m.id === id)?.name ?? "Unknown";

    const shares = new Map<string, Map<string, number>>();
    for (const { expenseId, memberId, amount } of splits) {
      const expenseShares = shares.get(expenseId) ?? new Map();
      shares.set(expenseId, expenseShares.set(memberId, Number(amount)));
    }

    const entries: SheetEntry[] = [
      ...expenses.map((e) => ({
        type: "Expense" as const,
        date: toDateString(e.expenseDate),
        title: e.title,
        category: e.category && getCategoryLabel(e.category),
        amount: Number(e.amount),
        paidBy: getName(e.paidByUserId),
        paidTo: null,
        note: e.note,
        shares: shares.get(e.id) ?? new Map(),
        original: e.originalCurrency
          ? describeOriginal(
              {
                amount: Number(e.originalAmount),
                currency: e.originalCurrency,
                rate: Number(e.exchangeRate),
              },
              group.currency,
            )
          : undefined,
      })),
      ...payments.map((p) => ({
        type: "Payment" as const,
        date: p.settledOn ?? toDateString(new Date(p.createdAt)),
        title: null,
        category: null,
        amount: p.amount,
        paidBy: getName(p.fromMemberId),
        paidTo: getName(p.toMemberId),
        note: p.note,
        shares: new Map(),
      })),
    ].sort((a, b) => a.date.localeCompare(b.date));

    const { rows, columns } = buildGroupSheet(
      entries,
      members,
      group.currency,
      getCurrencyDecimals(group.currency),
    );
    return {
      groupName: group.name,
      file: await writeExcelFile(
        rows,
        { sheet: "Expenses", columns, stickyRowsCount: 1 },
        { fontFamily: "Calibri", fontSize: 12 },
      ).toArrayBuffer(),
    };
  });
}
