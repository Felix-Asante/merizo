export type ExpenseChange = {
  field:
    | "title"
    | "amount"
    | "date"
    | "note"
    | "paidBy"
    | "split"
    | "name"
    | "type"
    | "currency";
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
  | "month_reopened"
  | "member_joined"
  | "member_left"
  | "member_removed"
  | "admin_added"
  | "admin_removed"
  | "ownership_transferred"
  | "group_edited"
  | "group_deleted"
  | "invite_link_reset";

export type ActivityLogData = {
  title?: string;
  amount?: number;
  changes?: ExpenseChange[];
  fromMemberId?: string;
  toMemberId?: string;
  /** Who a membership change is about. */
  memberId?: string;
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
