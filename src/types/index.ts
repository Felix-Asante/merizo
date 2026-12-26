import type { CombinedSuggestion, UserBalance } from "@/lib/settlement-engine";
import type { ActivityItem } from "./expenses";
import type { PaymentToConfirm, SettleMember } from "./settlement";

export type CurrencyOption = {
  code: string;
  symbol: string;
  /** Defaults to 2 */
  decimals?: number;
  name: string;
};

export type SplitMethod = "equal" | "exact" | "percentage" | "shares";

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
  paymentsToConfirm: PaymentToConfirm[];
  /** People waiting to join. Always empty for members who aren't admins. */
  joinRequests: {
    userId: string;
    name: string;
    email: string;
    requestedAt: Date;
  }[];
  /** People without an account, for admins to match with who joins. */
  guests: { id: string; name: string }[];
  isAdmin: boolean;
  currentMemberId: string;
  userName: string;
};
