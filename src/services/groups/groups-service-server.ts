"use server";

import { auth } from "@/lib/auth";
import { withAuthenticatedUser } from "@/lib/auth/server";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { Logger } from "@/lib/logger";
import { checkLimit } from "@/services/auth/rate-limit";
import type { CreateGroupBody } from "@/types/groups";
import { createGroupSchema } from "@/validation/group-validation";
import { getUserErrorMessage } from "@/utils/errors/user-error";
import { generateGroupCode } from "@/utils/group/code-generator";
import { getGroupMembersTag, getUserGroupsTag } from "@/utils/cache";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";

const logger = new Logger("GroupServiceServer");

async function getCachedUserGroups(userId: string) {
  return groupRepo.getUserGroups(userId);
}

export async function getUserGroups() {
  try {
    const groups = await withAuthenticatedUser((user) =>
      getCachedUserGroups(user.id),
    );
    return { error: null, data: groups };
  } catch (error) {
    // Lets the login redirect through
    unstable_rethrow(error);
    logger.error("Failed to get user groups", error as Error);
    return { error: error, data: [] };
  }
}

export async function createGroup(body: CreateGroupBody) {
  try {
    const result = await withAuthenticatedUser(async (user) => {
      const details = createGroupSchema.parse(body);
      await checkLimit("create-group", user.id);
      const response = await auth.api.createOrganization({
        body: {
          ...body,
          ...details,
          // Made here, or a chosen code could reveal which ones are taken
          inviteCode: generateGroupCode(),
          keepCurrentActiveOrganization: false,
        },
        headers: await headers(),
      });

      if (!response?.id) throw new Error("Failed to create group");

      await auth.api.setActiveOrganization({
        body: { organizationId: response.id },
        headers: await headers(),
      });

      revalidateTag(getUserGroupsTag(user.id), "max");
      revalidateTag(getGroupMembersTag(response.id), "max");
      revalidatePath("/", "layout");
      return { id: response.id, slug: response.slug };
    });
    return { error: null, success: true, data: result };
  } catch (error) {
    logger.error("Failed to create group", error as Error);
    return { error: getUserErrorMessage(error), success: false, data: null };
  }
}

export async function setActiveGroup(groupId: string) {
  try {
    await withAuthenticatedUser(async () => {
      await auth.api.setActiveOrganization({
        body: { organizationId: groupId },
        headers: await headers(),
      });
    });
    return { error: null, success: true };
  } catch (error) {
    logger.error("Failed to set active group", error as Error);
    return { error: error, success: false };
  }
}
