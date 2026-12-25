import { formatPeriodLabel } from "@/lib/settlement-engine";
import type { ActivityLogEntry, ExpenseChange } from "@/types/activity-log";
import { formatMoney } from "./money";

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    // Same result on the server and in the browser
    timeZone: "UTC",
  }).format(new Date(date));
}

const LABELS: Record<ExpenseChange["field"], string> = {
  title: "Title",
  amount: "Amount",
  date: "Date",
  note: "Note",
  paidBy: "Paid by",
  split: "Split",
};

export function describeLogEntry(
  { action, data, actorId }: ActivityLogEntry,
  names: Map<string, string>,
  currency: string,
): { text: string; changes: string[] } {
  const name = (id?: string) => names.get(id ?? "") ?? "Someone";
  const actor = name(actorId);
  const money = formatMoney(data.amount ?? 0, currency);
  const month = formatPeriodLabel(data.year ?? 0, data.month ?? 0);
  const payment = `a ${money} payment from ${name(data.fromMemberId)} to ${name(data.toMemberId)} for ${month}`;

  const show = (field: ExpenseChange["field"], value: string | number | null | undefined) => {
    if (value === null || value === undefined || value === "") return "none";
    if (field === "amount") return formatMoney(Number(value), currency);
    if (field === "date") return formatDate(String(value));
    if (field === "paidBy") return name(String(value));
    return String(value);
  };

  const text = {
    expense_added: `${actor} added "${data.title}" for ${money}`,
    expense_edited: `${actor} edited "${data.title}"`,
    expense_deleted: `${actor} deleted "${data.title}" for ${money}`,
    settlement_recorded: `${actor} recorded ${payment}`,
    settlement_undone: `${actor} undid ${payment}`,
    month_closed: `${actor} closed ${month}`,
    month_reopened: `${actor} reopened ${month}`,
  }[action];

  const changes = (data.changes ?? []).map((c) =>
    c.field === "split"
      ? "Split changed"
      : `${LABELS[c.field]}: ${show(c.field, c.from)} → ${show(c.field, c.to)}`,
  );

  return { text, changes };
}
