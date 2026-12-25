"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { ActivityLogRepo } from "@/lib/db/pg/drizzle/activity-log-repo";
import { ExpenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { GroupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { Logger } from "@/lib/logger";
import { generateSuggestions, isMonthOver } from "@/lib/settlement-engine";
import { getUserErrorMessage, UserError } from "@/utils/errors/user-error";
import {
  manualSettlementSchema,
  type ManualSettlementFormValues,
} from "@/validation/settlement-validation";
import { revalidatePath } from "next/cache";
import { assertGroupMembers, assertOpenPeriod, isGroupAdmin } from "./guards";

const logger = new Logger("SettlementActions");

type ActionResult = Promise<{ error: string | null }>;
type Repos = { expenses: ExpenseRepo; groups: GroupRepo; log: ActivityLogRepo };

async function runForUser(
  name: string,
  action: (userId: string, repos: Repos) => Promise<void>,
): ActionResult {
  try {
    await withAuthenticatedUser((user) =>
      withTransaction((tx) =>
        action(user.id, {
          expenses: new ExpenseRepo(tx),
          groups: new GroupRepo(tx),
          log: new ActivityLogRepo(tx),
        }),
      ),
    );
    revalidatePath("/", "layout");
    return { error: null };
  } catch (error) {
    logger.error(`Failed to ${name}`, error as Error);
    return { error: getUserErrorMessage(error) };
  }
}

export async function recordSettlement(
  groupId: string,
  values: ManualSettlementFormValues,
): ActionResult {
  return runForUser("record settlement", async (userId, repos) => {
    const body = manualSettlementSchema.parse(values);
    const me = await assertGroupMembers(
      repos.groups,
      groupId,
      userId,
      [body.fromId, body.toId],
      () => true,
    );
    if (![body.fromId, body.toId].includes(me.id) && !isGroupAdmin(me.role)) {
      throw new UserError("You can only record payments you made or received.");
    }
    const period = await assertOpenPeriod(repos.groups, groupId, body.periodId);

    await repos.expenses.createSettlement(
      period.id,
      [
        {
          fromMemberId: body.fromId,
          toMemberId: body.toId,
          amount: body.amount.toString(),
        },
      ],
      { note: body.note, settledOn: body.date },
    );
    await repos.log.add(groupId, me.id, {
      action: "settlement_recorded",
      data: {
        amount: body.amount,
        fromMemberId: body.fromId,
        toMemberId: body.toId,
        year: period.year,
        month: period.month,
      },
    });
  });
}

export async function undoSettlement(
  groupId: string,
  settlementId: string,
): ActionResult {
  return runForUser("undo settlement", async (userId, repos) => {
    const me = await assertGroupMembers(repos.groups, groupId, userId);
    const items = await repos.expenses.getSettlementItems(groupId, settlementId);
    if (items.length === 0) {
      throw new UserError("This settlement was already undone.");
    }
    const isInvolved = items.some(
      (i) => i.fromMemberId === me.id || i.toMemberId === me.id,
    );
    if (!isInvolved && !isGroupAdmin(me.role)) {
      throw new UserError(
        "Only the people in this payment or a group admin can undo it.",
      );
    }
    const period = await assertOpenPeriod(
      repos.groups,
      groupId,
      items[0].periodId,
    );
    if (!(await repos.expenses.deleteSettlement(settlementId))) {
      throw new UserError("This settlement was already undone.");
    }

    for (const item of items) {
      await repos.log.add(groupId, me.id, {
        action: "settlement_undone",
        data: {
          amount: Number(item.amount),
          fromMemberId: item.fromMemberId,
          toMemberId: item.toMemberId,
          year: period.year,
          month: period.month,
        },
      });
    }
  });
}

export async function setMonthClosed(
  groupId: string,
  periodId: string,
  closed: boolean,
): ActionResult {
  return runForUser("change month status", async (userId, repos) => {
    const me = await assertGroupMembers(repos.groups, groupId, userId);
    if (!isGroupAdmin(me.role)) {
      throw new UserError("Only a group admin can close or reopen a month.");
    }
    // Waits for expenses and settlements that are being saved
    const period = await repos.groups.lockPeriod(groupId, periodId, "update");
    if (!period) throw new UserError("That month doesn't exist in this group.");
    if ((period.status === "finalized") === closed) return;

    if (closed) {
      if (!isMonthOver(period.year, period.month)) {
        throw new UserError("You can close a month once it's over.");
      }
      // Closed months leave Settle Up, so an open debt would disappear
      const balances = await repos.expenses.getMemberBalances(groupId);
      const open = balances.filter((b) => b.periodId === periodId);
      if (generateSuggestions(open).length > 0) {
        throw new UserError("Settle everything in this month before closing it.");
      }
    }

    await repos.groups.setPeriodStatus(periodId, closed ? me.id : null);
    await repos.log.add(groupId, me.id, {
      action: closed ? "month_closed" : "month_reopened",
      data: { year: period.year, month: period.month },
    });
  });
}
