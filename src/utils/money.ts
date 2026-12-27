import { CURRENCIES } from "@/config/constants";
import type { OriginalAmount } from "@/types/expenses";

export function getCurrencyDecimals(currency?: string) {
  return CURRENCIES.find((c) => c.code === currency)?.decimals ?? 2;
}

/**
 * Cleans up what was typed in an amount field. Accepts a comma for decimals and
 * unfinished amounts ("12."). Null when it isn't an amount.
 */
export function cleanAmountInput(text: string, decimals = 2) {
  const clean = text.replace(",", ".");
  const pattern =
    decimals === 0 ? /^\d*$/ : new RegExp(`^\\d*\\.?\\d{0,${decimals}}$`);
  return pattern.test(clean) ? clean : null;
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

/** "€40.00 (1 EUR = 10.85 MAD)" */
export const describeOriginal = (
  { amount, currency, rate }: OriginalAmount,
  groupCurrency?: string,
) => `${formatMoney(amount, currency)} (1 ${currency} = ${rate} ${groupCurrency})`;
