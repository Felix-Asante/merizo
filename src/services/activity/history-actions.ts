"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { activityLogRepo } from "@/lib/db/pg/drizzle/activity-log-repo";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { assertGroupMembers } from "@/services/expenses/guards";

const PAGE_SIZE = 30;

export async function getHistoryPageData(groupId: string, page: number) {
  return withAuthenticatedUser(async (user) => {
    await assertGroupMembers(groupRepo, groupId, user.id);
    const [members, group, rows] = await Promise.all([
      groupRepo.getGroupMembers(groupId),
      groupRepo.getById(groupId),
      // One extra row tells us whether there is another page
      activityLogRepo.list(groupId, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE),
    ]);

    return {
      entries: rows.slice(0, PAGE_SIZE),
      hasMore: rows.length > PAGE_SIZE,
      members: members.map((m) => ({ id: m.id, name: m.name })),
      currency: group.currency,
    };
  });
}
