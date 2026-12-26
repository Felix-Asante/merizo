import { CURRENCIES } from "@/config/constants";
import { authClient } from "@/lib/auth/client";
import { formatMoney, getCurrencyDecimals } from "@/utils/money";

/** The group's currency, or the given one. */
export function useCurrency(other?: string | null) {
  const { data: activeGroup } = authClient.useActiveOrganization();
  const code = other ?? activeGroup?.currency;

  return {
    code,
    symbol: CURRENCIES.find((c) => c.code === code)?.symbol ?? "",
    decimals: getCurrencyDecimals(code),
    format: (amount: number) => formatMoney(amount, code),
  };
}
