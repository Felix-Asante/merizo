export const REPEAT_FREQUENCIES = ["weekly", "monthly", "yearly"] as const;
export type RepeatFrequency = (typeof REPEAT_FREQUENCIES)[number];

export const REPEAT_TEXT: Record<RepeatFrequency, string> = {
  weekly: "every week",
  monthly: "every month",
  yearly: "every year",
};

const toDateString = (date: Date) => date.toISOString().slice(0, 10);

/**
 * The first repeat after the given day. All dates are YYYY-MM-DD.
 * Counts from the start, so the 31st comes back after a shorter month.
 */
export function getNextDate(
  start: string,
  frequency: RepeatFrequency,
  after: string,
) {
  const [year, month, day] = start.split("-").map(Number);
  for (let n = 1; ; n++) {
    let date: Date;
    if (frequency === "weekly") {
      date = new Date(Date.UTC(year, month - 1, day + 7 * n));
    } else {
      const target = month - 1 + (frequency === "yearly" ? 12 : 1) * n;
      const lastDay = new Date(Date.UTC(year, target + 1, 0)).getUTCDate();
      date = new Date(Date.UTC(year, target, Math.min(day, lastDay)));
    }
    const next = toDateString(date);
    if (next > after) return next;
  }
}

/** "2026-12-28" becomes "2027-01-01". */
export function getNextMonthStart(date: string) {
  const [year, month] = date.split("-").map(Number);
  return toDateString(new Date(Date.UTC(year, month, 1)));
}
