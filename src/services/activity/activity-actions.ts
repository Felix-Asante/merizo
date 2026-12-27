"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { formatPeriodLabel } from "@/lib/settlement-engine";
import { assertGroupMembers } from "@/services/expenses/guards";
import { addDueExpenses } from "@/services/expenses/recurring";

const PAGE_SIZE = 20;

export interface ActivityFilters {
  memberId?: string;
  periodId?: string;
  search?: string;
  page: number;
}

export type ActivityPageData = Awaited<ReturnType<typeof getActivityPageData>>;

export async function getActivityPageData(
  groupId: string,
  { page, ...filters }: ActivityFilters,
) {
  return withAuthenticatedUser(async (user) => {
    const me = await assertGroupMembers(groupRepo, groupId, user.id);
    await addDueExpenses(groupId);
    const [{ items, total }, members, periods] = await Promise.all([
      groupRepo.getActivityFeed(groupId, me.id, {
        ...filters,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      }),
      groupRepo.getGroupMembers(groupId),
      groupRepo.getGroupPeriods(groupId),
    ]);

    return {
      items,
      total,
      totalPages: Math.ceil(total / PAGE_SIZE),
      currentMemberId: me.id,
      members: members.map((m) => ({ id: m.id, name: m.name })),
      periods: periods.map((p) => ({
        id: p.id,
        label: formatPeriodLabel(p.year, p.month),
      })),
    };
  });
}
