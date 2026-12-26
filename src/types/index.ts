import type { CombinedSuggestion, UserBalance } from "@/lib/settlement-engine";
import type { ActivityItem } from "./expenses";
import type { SettleMember } from "./settlement";

export type CurrencyOption = {
  code: string;
  symbol: string;
  /** Defaults to 2 */
  decimals?: number;
  name: string;
};

export type SplitMethod = "equal" | "exact" | "percentage";

export type SplitResult = {
  memberId: string;
  amount: number;
};

export type SplitPreviewItem = {
  memberId: string;
  name: string;
  share: number;
  relation: "owes_you" | "you_owe";
};

export type DashboardData = {
  groupId: string;
  balance: UserBalance;
  /** What the current member has to pay or receive, over all open months. */
  debts: CombinedSuggestion[];
  members: SettleMember[];
  /** Names of everyone still in the group, starting with the current member. */
  people: string[];
  activities: ActivityItem[];
  /** People waiting to join. Always 0 for members who aren't admins. */
  requestCount: number;
  currentMemberId: string;
  userName: string;
};
