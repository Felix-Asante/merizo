import type { RepeatFrequency } from "@/utils/expense/recurrence";

export type ExpenseChange = {
  field:
    | "title"
    | "amount"
    | "date"
    | "note"
    | "category"
    | "paidBy"
    | "split"
    | "name"
    | "type"
    | "currency"
    | "repeat";
  /** Member ids for paidBy, YYYY-MM-DD for date. Left out for split. */
  from?: string | number | null;
  to?: string | number | null;
};

export type ActivityLogAction =
  | "expense_added"
  | "expense_edited"
  | "expense_deleted"
  | "recurring_edited"
  | "recurring_stopped"
  | "settlement_recorded"
  | "settlement_undone"
  | "settlement_confirmed"
  | "settlement_declined"
  | "month_closed"
  | "month_reopened"
  | "guest_added"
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
  /** Set when the added expense repeats. */
  repeat?: RepeatFrequency;
  /** Added by a repeating expense, not by hand. */
  isAutomatic?: boolean;
  fromMemberId?: string;
  toMemberId?: string;
  /** Who a membership change is about. */
  memberId?: string;
  /** Whose place the new member took over. */
  guestName?: string;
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
