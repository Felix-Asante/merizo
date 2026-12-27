"use server";

import { auth } from "@/lib/auth";
import { withAuthenticatedUser } from "@/lib/auth/server";
import { AccountRepo } from "@/lib/db/pg/drizzle/account-repo";
import {
  notificationRepo,
  type EmailPreferences,
} from "@/lib/db/pg/drizzle/notification-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { sendPasswordChangedEmail } from "@/lib/email/auth-emails";
import { Logger } from "@/lib/logger";
import { getUserErrorMessage } from "@/utils/errors/user-error";
import {
  changePasswordSchema,
  emailPreferencesSchema,
  type ChangePasswordInput,
} from "@/validation/auth-validation";
import { headers } from "next/headers";
import { after } from "next/server";
import { checkPassword } from "./check-password";

const logger = new Logger("AccountActions");

/**
 * Removes the user's personal data and access. Shared expenses stay, under the
 * name "Deleted user", so other people's balances don't change.
 */
export async function deleteAccount(
  password: string,
): Promise<{ error: string | null }> {
  try {
    await withAuthenticatedUser(async (user) => {
      await checkPassword(user.id, password);

      await withTransaction(async (tx) => {
        const repo = new AccountRepo(tx);
        for (const groupId of await repo.getGroupIds(user.id)) {
          await repo.leaveGroup(groupId, user.id);
        }
        await repo.anonymizeUser(user.id, user.email);
      });
    });
    return { error: null };
  } catch (error) {
    logger.error("Failed to delete account", error as Error);
    return { error: getUserErrorMessage(error) };
  }
}

export async function updateEmailPreferences(
  values: EmailPreferences,
): Promise<{ error: string | null }> {
  try {
    const preferences = emailPreferencesSchema.parse(values);
    await withAuthenticatedUser((user) =>
      notificationRepo.updatePreferences(user.id, preferences),
    );
    return { error: null };
  } catch (error) {
    logger.error("Failed to update email preferences", error as Error);
    return { error: getUserErrorMessage(error) };
  }
}

/** Keeps this session and logs out every other device. */
export async function changePassword(
  values: ChangePasswordInput,
): Promise<{ error: string | null }> {
  try {
    const { currentPassword, password } = changePasswordSchema.parse(values);
    await withAuthenticatedUser(async (user) => {
      await checkPassword(user.id, currentPassword);
      const requestHeaders = await headers();
      await auth.api.changePassword({
        body: { currentPassword, newPassword: password },
        headers: requestHeaders,
      });
      after(() => sendPasswordChangedEmail(user.email));
      await auth.api.revokeOtherSessions({ headers: requestHeaders });
    });
    return { error: null };
  } catch (error) {
    logger.error("Failed to change password", error as Error);
    return { error: getUserErrorMessage(error) };
  }
}
