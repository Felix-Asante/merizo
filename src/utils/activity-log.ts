import { getCategoryLabel } from "@/config/constants";
import { formatPeriodLabel } from "@/lib/settlement-engine";
import type { ActivityLogEntry, ExpenseChange } from "@/types/activity-log";
import { REPEAT_TEXT, type RepeatFrequency } from "./expense/recurrence";
import { formatMoney } from "./money";

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    // Same result on the server and in the browser
    timeZone: "UTC",
  }).format(new Date(date));
}

/** "Jan 31", for lists where the year is clear. */
export function formatDay(date: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

/** "2026-01" becomes "January 2026". */
export function formatMonth(month: string) {
  const [year, number] = month.split("-").map(Number);
  return formatPeriodLabel(year, number - 1);
}

const LABELS: Record<ExpenseChange["field"], string> = {
  title: "Title",
  amount: "Amount",
  date: "Date",
  note: "Note",
  category: "Category",
  paidBy: "Paid by",
  split: "Split",
  name: "Name",
  type: "Type",
  currency: "Currency",
  repeat: "Repeats",
};

export function describeLogEntry(
  { action, data, actorId }: ActivityLogEntry,
  names: Map<string, string>,
  currency: string,
): {
  text: string;
  /** From and to are left out for a change of the split. */
  changes: { label: string; from?: string; to?: string }[];
} {
  const name = (id?: string) => names.get(id ?? "") ?? "Someone";
  const actor = name(actorId);
  const person = name(data.memberId);
  const place = data.guestName ? ` as "${data.guestName}"` : "";
  const money = formatMoney(data.amount ?? 0, currency);
  const month = formatPeriodLabel(data.year ?? 0, data.month ?? 0);
  const payment = `a ${money} payment from ${name(data.fromMemberId)} to ${name(data.toMemberId)} for ${month}`;

  const show = (field: ExpenseChange["field"], value: string | number | null | undefined) => {
    if (value === null || value === undefined || value === "") return "none";
    if (field === "amount") return formatMoney(Number(value), currency);
    if (field === "date") return formatDate(String(value));
    if (field === "paidBy") return name(String(value));
    if (field === "repeat") return REPEAT_TEXT[value as RepeatFrequency];
    if (field === "category") return getCategoryLabel(String(value));
    return String(value);
  };

  const text = {
    expense_added: data.isAutomatic
      ? `"${data.title}" was added automatically for ${money}`
      : `${actor} added "${data.title}" for ${money}${data.repeat ? `, repeating ${REPEAT_TEXT[data.repeat]}` : ""}`,
    recurring_edited: `${actor} edited the recurring expense "${data.title}"`,
    recurring_stopped: `${actor} stopped "${data.title}" from repeating`,
    expense_edited: `${actor} edited "${data.title}"`,
    expense_deleted: `${actor} deleted "${data.title}" for ${money}`,
    settlement_recorded: `${actor} recorded ${payment}`,
    settlement_undone: `${actor} undid ${payment}`,
    settlement_confirmed: `${actor} confirmed ${payment}`,
    settlement_declined: `${actor} didn't receive a ${money} payment from ${name(data.fromMemberId)} for ${month}, so it was removed`,
    month_closed: `${actor} closed ${month}`,
    month_reopened: `${actor} reopened ${month}`,
    member_joined:
      data.memberId === actorId
        ? `${actor} joined${place}`
        : `${actor} let ${person} in${place}`,
    guest_added: `${actor} added ${person} without an account`,
    member_left: `${actor} left`,
    member_removed: `${actor} removed ${person}`,
    admin_added: `${actor} made ${person} an admin`,
    admin_removed: `${actor} removed ${person} as admin`,
    ownership_transferred: `${actor} made ${person} the owner`,
    group_edited: `${actor} changed the group's details`,
    group_deleted: `${actor} deleted the group`,
    invite_link_reset: `${actor} reset the invite link`,
  }[action];

  const changes = (data.changes ?? []).map((c) =>
    c.field === "split"
      ? { label: "Split changed" }
      : {
          label: LABELS[c.field],
          from: show(c.field, c.from),
          to: show(c.field, c.to),
        },
  );

  return { text, changes };
}
