import { CURRENCIES } from "@/config/constants";

export function getCurrencyDecimals(currency?: string) {
  return CURRENCIES.find((c) => c.code === currency)?.decimals ?? 2;
}

/** Whether the text is an amount, or the start of one ("12."). */
export function isAmountInput(text: string, decimals = 2) {
  return (decimals === 0 ? /^\d*$/ : /^\d*\.?\d{0,2}$/).test(text);
}

/** Unknown or not-yet-loaded currencies fall back to a plain number. */
export function formatMoney(amount: number, currency?: string): string {
  if (!CURRENCIES.some((c) => c.code === currency)) return amount.toFixed(2);
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    // Old JPY shares can still have decimals
    maximumFractionDigits: 2,
  }).format(amount);
}
