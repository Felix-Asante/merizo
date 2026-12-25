import { CURRENCIES } from "@/config/constants";
import { authClient } from "@/lib/auth/client";
import { formatMoney, getCurrencyDecimals } from "@/utils/money";

export function useCurrency() {
  const { data: activeGroup } = authClient.useActiveOrganization();
  const code = activeGroup?.currency;

  return {
    symbol: CURRENCIES.find((c) => c.code === code)?.symbol ?? "",
    decimals: getCurrencyDecimals(code),
    format: (amount: number) => formatMoney(amount, code),
  };
}
