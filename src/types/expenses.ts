import type { CategoryId } from "@/config/constants";
import type { SplitMethod, SplitResult } from ".";
import type { ActivityLogEntry } from "./activity-log";
import type { RepeatFrequency } from "@/utils/expense/recurrence";

export type Expense = {
  id: string;
  title: string;
  note: string | null;
  organizationId: string;
  paidByUserId: string;
  amount: number;
  splitType: SplitType;
  createdAt: Date;
  expenseDate: Date;
  periodId: string;
};

export type SplitType = "percentage" | "equal" | "custom";

export type ExpenseBody = {
  amount: number;
  title: string;
  date: string;
  note?: string;
  splitMethod: SplitMethod;
  paidById: string;
  participantIds: string[];
  customSplits: Record<string, number>;
  repeat?: RepeatFrequency | null;
  category: CategoryId;
};

export type ExpenseMember = { id: string; userId: string; name: string };

export type ExpenseFormData = {
  groupId: string;
  currentMemberId: string;
  members: ExpenseMember[];
  expense: {
    id: string;
    /** The id and values are of a repeating expense, and the date is its next. */
    isRecurring?: boolean;
    /** Older expenses can be without a category. */
    values: Omit<ExpenseBody, "category"> & { category?: CategoryId };
  } | null;
};

export type ExpenseDetails = {
  id: string;
  title: string;
  note: string | null;
  amount: number;
  date: string;
  paidById: string;
  category: CategoryId | null;
  splits: SplitResult[];
  isClosed: boolean;
  canManage: boolean;
  addedById: string;
  currency: string;
  /** Null when it doesn't repeat, or not anymore. */
  repeats: { frequency: RepeatFrequency; nextDate: string; isPaused: boolean } | null;
  currentMemberId: string;
  members: { id: string; name: string }[];
  history: ActivityLogEntry[];
};

export type ActivityItem = {
  id: string;
  kind: "expense" | "settlement";
  /** The settlement's note, if it has one. */
  title: string | null;
  amount: number;
  /** YYYY-MM-DD */
  date: string;
  from: { id: string; name: string };
  to: { id: string; name: string } | null;
  /** The current member's share of an expense. */
  myShare: number;
};
