import type { CategoryId } from "@/config/constants";

/** What was spent in one month (YYYY-MM) on one category. */
export type SpendingRow = {
  month: string;
  category: CategoryId | null;
  total: number;
  /** The current member's part of it. */
  mine: number;
};

const SHOWN_MONTHS = 6;

export function addMonths(month: string, count: number) {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + count, 1))
    .toISOString()
    .slice(0, 7);
}

const sum = (rows: SpendingRow[], key: "total" | "mine") =>
  // Rounded, or adding decimals leaves dust like 0.30000000000000004
  Math.round(rows.reduce((acc, row) => acc + row[key], 0) * 100) / 100;

/** Totals for one month, its categories and the months around it. */
export function summarizeSpending(
  rows: SpendingRow[],
  selected: string,
  currentMonth: string,
) {
  const getMonth = (month: string) => rows.filter((r) => r.month === month);
  const latest = rows.reduce(
    (max, r) => (r.month > max ? r.month : max),
    currentMonth,
  );
  // Six months ending at the latest one, or at the selected one if it's older
  const recentStart = addMonths(latest, 1 - SHOWN_MONTHS);
  const end = selected >= recentStart ? latest : selected;
  const start = addMonths(end, 1 - SHOWN_MONTHS);
  const total = sum(getMonth(selected), "total");

  return {
    month: selected,
    total,
    mine: sum(getMonth(selected), "mine"),
    previousTotal: sum(getMonth(addMonths(selected, -1)), "total"),
    categories: getMonth(selected)
      .map((r) => ({
        ...r,
        percent: total > 0 ? Math.round((r.total / total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total),
    months: Array.from({ length: SHOWN_MONTHS }, (_, i) => {
      const month = addMonths(start, i);
      return { month, total: sum(getMonth(month), "total") };
    }),
    earlier: rows.some((r) => r.month < start) ? addMonths(start, -1) : null,
    later: end < latest ? latest : null,
  };
}
