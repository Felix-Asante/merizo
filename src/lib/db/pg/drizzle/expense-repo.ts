import type { DbClientOrTransaction } from "@/lib/db/pg";
import db from "@/lib/db/pg";
import type { PeriodBalance } from "@/types/settlement";
import {
  expense,
  expenseSplit,
  monthlyPeriods,
  settlements,
  settlementItems,
} from "./schemas/expense-schema";
import type { InferInsertModel } from "drizzle-orm";
import { and, desc, eq, getTableColumns, sql } from "drizzle-orm";

type ExpenseInsertSchema = InferInsertModel<typeof expense>;
type ExpenseSplitInsertSchema = InferInsertModel<typeof expenseSplit>;

export class ExpenseRepo {
  constructor(private readonly db: DbClientOrTransaction) {}

  async create(createExpenseBody: ExpenseInsertSchema) {
    const [newExpense] = await this.db
      .insert(expense)
      .values(createExpenseBody)
      .returning();
    return newExpense;
  }

  async createExpenseSplits(
    createExpenseSplitsBody: ExpenseSplitInsertSchema[],
  ) {
    const newExpenseSplits = await this.db
      .insert(expenseSplit)
      .values(createExpenseSplitsBody)
      .returning();
    return newExpenseSplits;
  }

  async getExpense(groupId: string, expenseId: string) {
    const [row] = await this.db
      .select({
        ...getTableColumns(expense),
        periodStatus: monthlyPeriods.status,
      })
      .from(expense)
      .innerJoin(monthlyPeriods, eq(monthlyPeriods.id, expense.periodId))
      .where(
        and(eq(expense.id, expenseId), eq(expense.organizationId, groupId)),
      );
    return row;
  }

  async lockExpense(groupId: string, expenseId: string) {
    const [row] = await this.db
      .select()
      .from(expense)
      .where(
        and(eq(expense.id, expenseId), eq(expense.organizationId, groupId)),
      )
      .for("update");
    return row;
  }

  async getSplits(expenseId: string) {
    return this.db
      .select()
      .from(expenseSplit)
      .where(eq(expenseSplit.expenseId, expenseId));
  }

  async update(expenseId: string, values: Partial<ExpenseInsertSchema>) {
    await this.db.update(expense).set(values).where(eq(expense.id, expenseId));
  }

  async delete(expenseId: string) {
    await this.db.delete(expense).where(eq(expense.id, expenseId));
  }

  async deleteSplits(expenseId: string) {
    await this.db
      .delete(expenseSplit)
      .where(eq(expenseSplit.expenseId, expenseId));
  }

  /** What each member is up or down in every open period of the group. */
  async getMemberBalances(groupId: string): Promise<PeriodBalance[]> {
    const { rows } = await this.db.execute<{
      period_id: string;
      member_id: string;
      expenses: string;
      settled: string;
    }>(sql`
      WITH p AS (
        SELECT id FROM ${monthlyPeriods}
        WHERE organization_id = ${groupId} AND status = 'open'
      )
      SELECT period_id, member_id, SUM(expenses) AS expenses, SUM(settled) AS settled
      FROM (
        SELECT e.period_id, e.paid_by_user_id AS member_id, e.amount AS expenses, 0 AS settled
        FROM ${expense} e JOIN p ON p.id = e.period_id
        UNION ALL
        SELECT e.period_id, s.member_id, -s.amount, 0
        FROM ${expenseSplit} s
        JOIN ${expense} e ON e.id = s.expense_id
        JOIN p ON p.id = e.period_id
        UNION ALL
        SELECT st.period_id, i.from_member_id, 0, i.amount
        FROM ${settlementItems} i
        JOIN ${settlements} st ON st.id = i.settlement_id
        JOIN p ON p.id = st.period_id
        UNION ALL
        SELECT st.period_id, i.to_member_id, 0, -i.amount
        FROM ${settlementItems} i
        JOIN ${settlements} st ON st.id = i.settlement_id
        JOIN p ON p.id = st.period_id
      ) entries
      GROUP BY period_id, member_id
    `);

    return rows.map((r) => ({
      periodId: r.period_id,
      memberId: r.member_id,
      expenses: Number(r.expenses),
      settled: Number(r.settled),
    }));
  }

  async getSettlementHistory(groupId: string) {
    return this.db
      .select({
        id: settlementItems.id,
        settlementId: settlementItems.settlementId,
        periodStatus: monthlyPeriods.status,
        fromMemberId: settlementItems.fromMemberId,
        toMemberId: settlementItems.toMemberId,
        amount: settlementItems.amount,
        periodId: settlements.periodId,
        periodYear: monthlyPeriods.year,
        periodMonth: monthlyPeriods.month,
        note: settlements.note,
        settledOn: settlements.settledOn,
        createdAt: settlements.createdAt,
      })
      .from(settlementItems)
      .innerJoin(settlements, eq(settlements.id, settlementItems.settlementId))
      .innerJoin(monthlyPeriods, eq(monthlyPeriods.id, settlements.periodId))
      .where(eq(monthlyPeriods.organizationId, groupId))
      .orderBy(desc(settlements.createdAt));
  }

  async getSettlementItems(groupId: string, settlementId: string) {
    return this.db
      .select({
        ...getTableColumns(settlementItems),
        periodId: settlements.periodId,
      })
      .from(settlementItems)
      .innerJoin(settlements, eq(settlements.id, settlementItems.settlementId))
      .innerJoin(monthlyPeriods, eq(monthlyPeriods.id, settlements.periodId))
      .where(
        and(
          eq(settlements.id, settlementId),
          eq(monthlyPeriods.organizationId, groupId),
        ),
      );
  }

  /** Returns false if it was already gone. */
  async deleteSettlement(settlementId: string) {
    const deleted = await this.db
      .delete(settlements)
      .where(eq(settlements.id, settlementId))
      .returning({ id: settlements.id });
    return deleted.length > 0;
  }

  async createSettlement(
    periodId: string,
    items: Array<{
      fromMemberId: string;
      toMemberId: string;
      amount: string;
    }>,
    details: { note?: string; settledOn: string },
  ) {
    const [settlement] = await this.db
      .insert(settlements)
      .values({
        id: crypto.randomUUID(),
        periodId,
        note: details.note || null,
        settledOn: details.settledOn,
        createdAt: new Date(),
      })
      .returning();

    if (items.length > 0) {
      await this.db.insert(settlementItems).values(
        items.map((item) => ({
          id: crypto.randomUUID(),
          settlementId: settlement.id,
          ...item,
        })),
      );
    }

    return settlement;
  }
}

export const expenseRepo = new ExpenseRepo(db);
