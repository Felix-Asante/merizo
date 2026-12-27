import type { ActivityLogAction, ActivityLogData } from "@/types/activity-log";
import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { group, member } from "./group-schema";

export const activityLog = pgTable(
  "activity_log",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => group.id, { onDelete: "cascade" }),
    actorId: text("actor_id")
      .notNull()
      .references(() => member.id),
    action: text("action").$type<ActivityLogAction>().notNull(),
    // Not a foreign key: the record outlives a deleted expense
    expenseId: text("expense_id"),
    data: jsonb("data").$type<ActivityLogData>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("activity_log_org_created_idx").on(
      table.organizationId,
      table.createdAt,
    ),
    index("activity_log_expense_idx").on(table.expenseId),
  ],
);
