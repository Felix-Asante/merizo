export type ExpenseChange = {
  field: "title" | "amount" | "date" | "note" | "paidBy" | "split";
  /** Member ids for paidBy, YYYY-MM-DD for date. Left out for split. */
  from?: string | number | null;
  to?: string | number | null;
};

export type ActivityLogAction =
  | "expense_added"
  | "expense_edited"
  | "expense_deleted"
  | "settlement_recorded"
  | "settlement_undone"
  | "month_closed"
  | "month_reopened";

export type ActivityLogData = {
  title?: string;
  amount?: number;
  changes?: ExpenseChange[];
  fromMemberId?: string;
  toMemberId?: string;
  year?: number;
  month?: number;
};

export type ActivityLogEntry = {
  id: string;
  actorId: string;
  action: ActivityLogAction;
  data: ActivityLogData;
  createdAt: Date;
};
