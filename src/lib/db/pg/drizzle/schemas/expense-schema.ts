import type { CategoryId } from "@/config/constants";
import type { ExpenseBody } from "@/types/expenses";
import type { RepeatFrequency } from "@/utils/expense/recurrence";
import {
  pgTable,
  text,
  numeric,
  timestamp,
  integer,
  pgEnum,
  date,
  uniqueIndex,
  index,
  jsonb,
  primaryKey,
} from "drizzle-orm/pg-core";
import { group, member } from "./group-schema";
import { relations } from "drizzle-orm";

export const monthlyPeriodStatus = pgEnum("monthly_period_status", [
  "open",
  "finalized",
]);

export const splitType = pgEnum("split_type", [
  "percentage",
  "equal",
  "exact",
  "custom",
  "shares",
]);

/** An expense that adds itself again every week, month or year. */
export const recurringExpense = pgTable(
  "recurring_expense",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => group.id, { onDelete: "cascade" }),
    createdById: text("created_by_id")
      .notNull()
      .references(() => member.id),
    // The form values, checked again every time an expense is added
    values: jsonb("values")
      .$type<
        Omit<ExpenseBody, "date" | "repeat" | "category"> & {
          category?: CategoryId | null;
        }
      >()
      .notNull(),
    frequency: text("frequency").$type<RepeatFrequency>().notNull(),
    startDate: date("start_date").notNull(),
    nextDate: date("next_date").notNull(),
    // Set when it can't be added anymore, like when someone in it has left
    pausedAt: timestamp("paused_at"),
    stoppedAt: timestamp("stopped_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("recurring_expense_org_next_idx").on(
      table.organizationId,
      table.nextDate,
    ),
  ],
);

export const expense = pgTable("expense", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  note: text("note"),
  // Required for new expenses. Null on those from before categories
  category: text("category").$type<CategoryId>(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => group.id, { onDelete: "cascade" }),
  paidByUserId: text("paid_by_user_id")
    .notNull()
    // No cascade: removing a member must not erase shared history
    .references(() => member.id),
  // Always in the group's currency
  amount: numeric("amount").notNull(),
  // What was typed, when it was paid in another currency
  originalAmount: numeric("original_amount"),
  originalCurrency: text("original_currency"),
  exchangeRate: numeric("exchange_rate"),
  splitType: splitType("split_type").default("equal").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expenseDate: timestamp("expense_date").notNull(),
  // Deleted expenses stay in the database. Every query has to skip them
  deletedAt: timestamp("deleted_at"),
  recurringExpenseId: text("recurring_expense_id").references(
    () => recurringExpense.id,
  ),
  periodId: text("period_id")
    .notNull()
    .references(() => monthlyPeriods.id, { onDelete: "cascade" }),
}, (table) => [
  index("expense_org_idx").on(table.organizationId),
  index("expense_period_idx").on(table.periodId),
  index("expense_paid_by_idx").on(table.paidByUserId),
  index("expense_recurring_idx").on(table.recurringExpenseId),
]);

export const expenseSplit = pgTable("expense_split", {
  id: text("id").primaryKey(),
  expenseId: text("expense_id")
    .notNull()
    .references(() => expense.id, { onDelete: "cascade" }),
  memberId: text("member_id")
    .notNull()
    .references(() => member.id),
  amount: numeric("amount").notNull(),
  // What was typed, for exact amounts in another currency
  originalAmount: numeric("original_amount"),
  percentage: numeric("percentage"),
  // How many shares this person takes, when split by shares
  shares: integer("shares"),
}, (table) => [
  index("expense_split_expense_idx").on(table.expenseId),
  index("expense_split_member_idx").on(table.memberId),
]);

export const monthlyPeriods = pgTable(
  "monthly_periods",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => group.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    month: integer("month").notNull(),
    status: monthlyPeriodStatus("status").default("open").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    finalizedAt: timestamp("finalized_at"),
    finalizedByUserId: text("finalized_by_user_id").references(() => member.id),
  },
  (table) => [
    uniqueIndex("monthly_periods_org_year_month_uidx").on(
      table.organizationId,
      table.year,
      table.month,
    ),
  ],
);

export const settlements = pgTable("settlements", {
  id: text("id").primaryKey(),
  periodId: text("period_id")
    .notNull()
    .references(() => monthlyPeriods.id, { onDelete: "cascade" }),
  note: text("note"),
  settledOn: date("settled_on"),
  // When the receiver said the money arrived. It counts before that too
  confirmedAt: timestamp("confirmed_at"),
  // Same as for expenses
  deletedAt: timestamp("deleted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("settlements_period_idx").on(table.periodId),
]);

export const settlementItems = pgTable("settlement_items", {
  id: text("id").primaryKey(),
  settlementId: text("settlement_id")
    .notNull()
    .references(() => settlements.id, { onDelete: "cascade" }),
  fromMemberId: text("from_member_id")
    .notNull()
    .references(() => member.id),
  toMemberId: text("to_member_id")
    .notNull()
    .references(() => member.id),
  amount: numeric("amount").notNull(),
}, (table) => [
  index("settlement_items_settlement_idx").on(table.settlementId),
  index("settlement_items_from_idx").on(table.fromMemberId),
  index("settlement_items_to_idx").on(table.toMemberId),
]);

/** When someone last asked a person to pay them back, so it stays polite. */
export const paymentReminder = pgTable(
  "payment_reminder",
  {
    fromMemberId: text("from_member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    toMemberId: text("to_member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    sentAt: timestamp("sent_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.fromMemberId, table.toMemberId] })],
);

// Relations

export const expenseRelations = relations(expense, ({ one, many }) => ({
  organization: one(group, {
    fields: [expense.organizationId],
    references: [group.id],
  }),
  paidByUser: one(member, {
    fields: [expense.paidByUserId],
    references: [member.id],
  }),
  period: one(monthlyPeriods, {
    fields: [expense.periodId],
    references: [monthlyPeriods.id],
  }),
  splits: many(expenseSplit),
}));

export const expenseSplitRelations = relations(expenseSplit, ({ one }) => ({
  expense: one(expense, {
    fields: [expenseSplit.expenseId],
    references: [expense.id],
  }),
  member: one(member, {
    fields: [expenseSplit.memberId],
    references: [member.id],
  }),
}));

export const monthlyPeriodRelations = relations(
  monthlyPeriods,
  ({ one, many }) => ({
    organization: one(group, {
      fields: [monthlyPeriods.organizationId],
      references: [group.id],
    }),
    expenses: many(expense),
    settlements: many(settlements),
  }),
);

export const settlementRelations = relations(settlements, ({ one, many }) => ({
  period: one(monthlyPeriods, {
    fields: [settlements.periodId],
    references: [monthlyPeriods.id],
  }),
  items: many(settlementItems),
}));

export const settlementItemRelations = relations(
  settlementItems,
  ({ one }) => ({
    settlement: one(settlements, {
      fields: [settlementItems.settlementId],
      references: [settlements.id],
    }),
    fromMember: one(member, {
      fields: [settlementItems.fromMemberId],
      references: [member.id],
    }),
    toMember: one(member, {
      fields: [settlementItems.toMemberId],
      references: [member.id],
    }),
  }),
);
