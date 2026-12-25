import { CURRENCIES } from "@/config/constants";
import { authClient } from "@/lib/auth/client";
import { formatMoney } from "@/utils/money";

export function useCurrency() {
  const { data: activeGroup } = authClient.useActiveOrganization();
  const code = activeGroup?.currency;

  return {
    symbol: CURRENCIES.find((c) => c.code === code)?.symbol ?? "",
    format: (amount: number) => formatMoney(amount, code),
  };
}
