"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { expenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { membershipRepo } from "@/lib/db/pg/drizzle/membership-repo";
import { isGroupAdmin } from "@/utils/group/permissions";
import { Logger } from "@/lib/logger";
import {
  combineSuggestions,
  computeUserBalance,
  getPaymentsToConfirm,
} from "@/lib/settlement-engine";
import { addDueExpenses } from "@/services/expenses/recurring";
import type { DashboardData } from "@/types";
import { unstable_rethrow } from "next/navigation";

const logger = new Logger("DashboardActions");

export async function getDashboardData(
  groupId: string,
): Promise<{ error: string | null; data: DashboardData | null }> {
  try {
    const data = await withAuthenticatedUser(async (user) => {
      const activeMember = await groupRepo.getActiveMember(groupId, user.id);
      if (!activeMember) {
        throw new Error("You are not a member of this group");
      }

      await addDueExpenses(groupId);

      const isAdmin = isGroupAdmin(activeMember.role);
      const [balances, periods, members, recent, requests, unconfirmed] =
        await Promise.all([
        expenseRepo.getMemberBalances(groupId),
        groupRepo.getGroupPeriods(groupId),
        groupRepo.getGroupMembers(groupId),
        groupRepo.getActivityFeed(groupId, activeMember.id, {
          limit: 5,
          orderBy: "created",
        }),
        isAdmin ? membershipRepo.listJoinRequests(groupId) : [],
        expenseRepo.getSettlementHistory(groupId, activeMember.id),
      ]);

      return {
        groupId,
        balance: computeUserBalance(balances, activeMember.id),
        debts: combineSuggestions(balances, periods).filter(
          (s) => s.from === activeMember.id || s.to === activeMember.id,
        ),
        members: members.map((m) => ({
          id: m.id,
          name: m.name,
          isCurrentUser: m.id === activeMember.id,
          hasLeft: !!m.leftAt,
          isGuest: m.isGuest,
        })),
        people: [
          user.name,
          ...members
            .filter((m) => !m.leftAt && m.id !== activeMember.id)
            .map((m) => m.name),
        ],
        activities: recent.items,
        joinRequests: requests,
        paymentsToConfirm: getPaymentsToConfirm(unconfirmed, activeMember.id),
        guests: members
          .filter((m) => m.isGuest && !m.leftAt)
          .map((m) => ({ id: m.id, name: m.name })),
        isAdmin,
        currentMemberId: activeMember.id,
        userName: user.name,
      };
    });

    return { error: null, data };
  } catch (error) {
    unstable_rethrow(error);
    logger.error("Failed to get dashboard data", error as Error);
    return { error: "Failed to load dashboard data", data: null };
  }
}
