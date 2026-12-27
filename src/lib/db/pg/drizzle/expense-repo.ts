import type { DbClientOrTransaction } from "@/lib/db/pg";
import db from "@/lib/db/pg";
import type { PeriodBalance, SettlementRecord } from "@/types/settlement";
import {
  expense,
  expenseSplit,
  monthlyPeriods,
  recurringExpense,
  settlements,
  settlementItems,
} from "./schemas/expense-schema";
import type { SpendingRow } from "@/utils/expense/spending";
import type { InferInsertModel } from "drizzle-orm";
import { and, desc, eq, getTableColumns, isNotNull, isNull, sql } from "drizzle-orm";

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

  async hasRecords(groupId: string) {
    const { rows } = await this.db.execute<{ found: boolean }>(sql`
      SELECT EXISTS (SELECT 1 FROM ${expense} WHERE organization_id = ${groupId} AND deleted_at IS NULL)
        OR EXISTS (
          SELECT 1 FROM ${settlements} s
          JOIN ${monthlyPeriods} p ON p.id = s.period_id
          WHERE p.organization_id = ${groupId} AND s.deleted_at IS NULL
        )
        OR EXISTS (SELECT 1 FROM ${recurringExpense} WHERE organization_id = ${groupId} AND stopped_at IS NULL) AS found
    `);
    return rows[0].found;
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
        and(
          eq(expense.id, expenseId),
          eq(expense.organizationId, groupId),
          isNull(expense.deletedAt),
        ),
      );
    return row;
  }

  async lockExpense(groupId: string, expenseId: string) {
    const [row] = await this.db
      .select()
      .from(expense)
      .where(
        and(
          eq(expense.id, expenseId),
          eq(expense.organizationId, groupId),
          isNull(expense.deletedAt),
        ),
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

  async listExpenses(groupId: string) {
    return this.db
      .select()
      .from(expense)
      .where(
        and(eq(expense.organizationId, groupId), isNull(expense.deletedAt)),
      )
      .orderBy(expense.expenseDate, expense.createdAt);
  }

  /** The splits of every expense in the group. */
  async listSplits(groupId: string) {
    return this.db
      .select(getTableColumns(expenseSplit))
      .from(expenseSplit)
      .innerJoin(expense, eq(expense.id, expenseSplit.expenseId))
      .where(
        and(eq(expense.organizationId, groupId), isNull(expense.deletedAt)),
      );
  }

  /** The last exchange rate used for each currency. */
  async getLastRates(groupId: string): Promise<Record<string, number>> {
    const rows = await this.db
      .selectDistinctOn([expense.originalCurrency], {
        currency: expense.originalCurrency,
        rate: expense.exchangeRate,
      })
      .from(expense)
      .where(
        and(
          eq(expense.organizationId, groupId),
          isNull(expense.deletedAt),
          isNotNull(expense.originalCurrency),
        ),
      )
      .orderBy(expense.originalCurrency, desc(expense.createdAt));
    return Object.fromEntries(
      rows.map((r) => [r.currency, Number(r.rate)]),
    );
  }

  async update(expenseId: string, values: Partial<ExpenseInsertSchema>) {
    await this.db.update(expense).set(values).where(eq(expense.id, expenseId));
  }

  async softDelete(expenseId: string) {
    await this.db
      .update(expense)
      .set({ deletedAt: new Date() })
      .where(eq(expense.id, expenseId));
  }

  async deleteSplits(expenseId: string) {
    await this.db
      .delete(expenseSplit)
      .where(eq(expenseSplit.expenseId, expenseId));
  }

  /** What the group spent per month and category, over all time. */
  async getSpendingRows(
    groupId: string,
    memberId: string,
  ): Promise<SpendingRow[]> {
    const { rows } = await this.db.execute<{
      month: string;
      category: SpendingRow["category"];
      total: string;
      mine: string;
    }>(sql`
      SELECT to_char(e.expense_date, 'YYYY-MM') AS month, e.category,
        SUM(e.amount) AS total, COALESCE(SUM(s.amount), 0) AS mine
      FROM ${expense} e
      LEFT JOIN ${expenseSplit} s
        ON s.expense_id = e.id AND s.member_id = ${memberId}
      WHERE e.organization_id = ${groupId} AND e.deleted_at IS NULL
      GROUP BY 1, 2
    `);
    return rows.map((r) => ({
      ...r,
      total: Number(r.total),
      mine: Number(r.mine),
    }));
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
        WHERE e.deleted_at IS NULL
        UNION ALL
        SELECT e.period_id, s.member_id, -s.amount, 0
        FROM ${expenseSplit} s
        JOIN ${expense} e ON e.id = s.expense_id
        JOIN p ON p.id = e.period_id
        WHERE e.deleted_at IS NULL
        UNION ALL
        SELECT st.period_id, i.from_member_id, 0, i.amount
        FROM ${settlementItems} i
        JOIN ${settlements} st ON st.id = i.settlement_id
        JOIN p ON p.id = st.period_id
        WHERE st.deleted_at IS NULL
        UNION ALL
        SELECT st.period_id, i.to_member_id, 0, -i.amount
        FROM ${settlementItems} i
        JOIN ${settlements} st ON st.id = i.settlement_id
        JOIN p ON p.id = st.period_id
        WHERE st.deleted_at IS NULL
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

  async getSettlementHistory(
    groupId: string,
    /** Only what this member still has to confirm. */
    receiverId?: string,
  ): Promise<SettlementRecord[]> {
    const rows = await this.db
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
        confirmedAt: settlements.confirmedAt,
        createdAt: settlements.createdAt,
      })
      .from(settlementItems)
      .innerJoin(settlements, eq(settlements.id, settlementItems.settlementId))
      .innerJoin(monthlyPeriods, eq(monthlyPeriods.id, settlements.periodId))
      .where(
        and(
          eq(monthlyPeriods.organizationId, groupId),
          isNull(settlements.deletedAt),
          ...(receiverId
            ? [
                eq(settlementItems.toMemberId, receiverId),
                isNull(settlements.confirmedAt),
                eq(monthlyPeriods.status, "open"),
              ]
            : []),
        ),
      )
      .orderBy(desc(settlements.createdAt));

    return rows.map(({ confirmedAt, ...row }) => ({
      ...row,
      amount: Number(row.amount),
      isConfirmed: confirmedAt !== null,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  /** Returns false if it was already confirmed or is gone. */
  async confirmSettlement(settlementId: string) {
    const confirmed = await this.db
      .update(settlements)
      .set({ confirmedAt: new Date() })
      .where(
        and(
          eq(settlements.id, settlementId),
          isNull(settlements.deletedAt),
          isNull(settlements.confirmedAt),
        ),
      )
      .returning({ id: settlements.id });
    return confirmed.length > 0;
  }

  async getSettlementItems(groupId: string, settlementId: string) {
    return this.db
      .select({
        ...getTableColumns(settlementItems),
        periodId: settlements.periodId,
        confirmedAt: settlements.confirmedAt,
      })
      .from(settlementItems)
      .innerJoin(settlements, eq(settlements.id, settlementItems.settlementId))
      .innerJoin(monthlyPeriods, eq(monthlyPeriods.id, settlements.periodId))
      .where(
        and(
          eq(settlements.id, settlementId),
          isNull(settlements.deletedAt),
          eq(monthlyPeriods.organizationId, groupId),
        ),
      );
  }

  /** Returns false if it was already gone. */
  async softDeleteSettlement(settlementId: string) {
    const deleted = await this.db
      .update(settlements)
      .set({ deletedAt: new Date() })
      .where(
        and(eq(settlements.id, settlementId), isNull(settlements.deletedAt)),
      )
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
    details: {
      note?: string;
      settledOn: string;
      createdAt: Date;
      isConfirmed: boolean;
    },
  ) {
    const [settlement] = await this.db
      .insert(settlements)
      .values({
        id: crypto.randomUUID(),
        periodId,
        note: details.note || null,
        settledOn: details.settledOn,
        confirmedAt: details.isConfirmed ? details.createdAt : null,
        createdAt: details.createdAt,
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
