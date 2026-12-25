import { CURRENCIES } from "@/config/constants";

/** Unknown or not-yet-loaded currencies fall back to a plain number. */
export function formatMoney(amount: number, currency?: string): string {
  if (!CURRENCIES.some((c) => c.code === currency)) return amount.toFixed(2);
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    // Shares can have decimals even in currencies like JPY
    maximumFractionDigits: 2,
  }).format(amount);
}
