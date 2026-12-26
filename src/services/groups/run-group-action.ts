import { withAuthenticatedUser } from "@/lib/auth/server";
import { ActivityLogRepo } from "@/lib/db/pg/drizzle/activity-log-repo";
import { ExpenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { GroupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { MembershipRepo } from "@/lib/db/pg/drizzle/membership-repo";
import { NotificationRepo } from "@/lib/db/pg/drizzle/notification-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { Logger } from "@/lib/logger";
import type { User } from "@/types/users";
import { getUserErrorMessage } from "@/utils/errors/user-error";
import { revalidatePath } from "next/cache";

const logger = new Logger("GroupActions");

export type ActionResult<T = void> = Promise<
  { error: null; data: T } | { error: string; data: null }
>;

export type Repos = {
  groups: GroupRepo;
  memberships: MembershipRepo;
  expenses: ExpenseRepo;
  log: ActivityLogRepo;
  notifications: NotificationRepo;
};

/** Runs a change in a transaction and turns failures into a message. */
export async function runGroupAction<T>(
  name: string,
  action: (user: User, repos: Repos) => Promise<T>,
  /** Runs first, outside the transaction. */
  before?: (user: User) => Promise<void>,
): ActionResult<T> {
  try {
    const data = await withAuthenticatedUser(async (user) => {
      await before?.(user);
      return withTransaction((tx) =>
        action(user, {
          groups: new GroupRepo(tx),
          memberships: new MembershipRepo(tx),
          expenses: new ExpenseRepo(tx),
          log: new ActivityLogRepo(tx),
          notifications: new NotificationRepo(tx),
        }),
      );
    });
    revalidatePath("/", "layout");
    return { error: null, data };
  } catch (error) {
    logger.error(`Failed to ${name}`, error as Error);
    return { error: getUserErrorMessage(error), data: null };
  }
}
