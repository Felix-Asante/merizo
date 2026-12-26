"use server";

import { withAuthenticatedUser } from "@/lib/auth/server";
import { ActivityLogRepo } from "@/lib/db/pg/drizzle/activity-log-repo";
import { ExpenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { GroupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { Logger } from "@/lib/logger";
import {
  ALL_MONTHS,
  allocatePayment,
  combineSuggestions,
  generateSuggestions,
  isMonthOver,
} from "@/lib/settlement-engine";
import { getUserErrorMessage, UserError } from "@/utils/errors/user-error";
import {
  manualSettlementSchema,
  type ManualSettlementFormValues,
} from "@/validation/settlement-validation";
import { revalidatePath } from "next/cache";
import { isGroupAdmin } from "@/utils/group/permissions";
import { sendLater } from "@/lib/email/send-later";
import {
  notifyPayer,
  notifyReceiver,
} from "@/services/notifications/payment-notifications";
import { assertGroupMembers, assertOpenPeriod } from "./guards";

const logger = new Logger("SettlementActions");

type Repos = { expenses: ExpenseRepo; groups: GroupRepo; log: ActivityLogRepo };

type ActionResult<T> = Promise<
  { error: null; data: T } | { error: string; data: null }
>;

async function runForUser<T>(
  name: string,
  action: (userId: string, repos: Repos) => Promise<T>,
): ActionResult<T> {
  try {
    const data = await withAuthenticatedUser((user) =>
      withTransaction((tx) =>
        action(user.id, {
          expenses: new ExpenseRepo(tx),
          groups: new GroupRepo(tx),
          log: new ActivityLogRepo(tx),
        }),
      ),
    );
    revalidatePath("/", "layout");
    return { error: null, data };
  } catch (error) {
    logger.error(`Failed to ${name}`, error as Error);
    return { error: getUserErrorMessage(error), data: null };
  }
}

/** A period id of ALL_MONTHS spreads the payment over the open months. */
export async function recordSettlement(
  groupId: string,
  values: ManualSettlementFormValues,
): ActionResult<{ settlementIds: string[]; isConfirmed: boolean }> {
  const result = await runForUser("record settlement", async (userId, repos) => {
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

    const parts =
      body.periodId === ALL_MONTHS
        ? await allocateAcrossMonths(repos, groupId, body)
        : [{ periodId: body.periodId, amount: body.amount }];

    // Whoever got the money doesn't have to confirm their own payment, and
    // someone without an account can't
    const receiver = (await repos.groups.getGroupMembers(groupId)).find(
      (m) => m.id === body.toId,
    );
    const isConfirmed = me.id === body.toId || !!receiver?.isGuest;
    const createdAt = new Date();
    const settlementIds: string[] = [];
    for (const part of parts) {
      const period = await assertOpenPeriod(
        repos.groups,
        groupId,
        part.periodId,
      );
      const settlement = await repos.expenses.createSettlement(
        period.id,
        [
          {
            fromMemberId: body.fromId,
            toMemberId: body.toId,
            amount: part.amount.toString(),
          },
        ],
        { note: body.note, settledOn: body.date, createdAt, isConfirmed },
      );
      settlementIds.push(settlement.id);
      await repos.log.add(groupId, me.id, {
        action: "settlement_recorded",
        data: {
          amount: part.amount,
          fromMemberId: body.fromId,
          toMemberId: body.toId,
          year: period.year,
          month: period.month,
        },
      });
    }
    return { settlementIds, isConfirmed };
  });
  if (result.error === null && !result.data.isConfirmed) {
    const { fromId, toId, amount } = values;
    sendLater(() => notifyReceiver({ groupId, fromId, toId, amount }));
  }
  return result;
}

async function allocateAcrossMonths(
  { groups, expenses }: Repos,
  groupId: string,
  body: ManualSettlementFormValues,
) {
  // Locked first, so two payments at once can't both clear the same debt
  const periods = await groups.lockOpenPeriods(groupId);
  const balances = await expenses.getMemberBalances(groupId);
  const debt = combineSuggestions(balances, periods).find(
    (s) => s.from === body.fromId && s.to === body.toId,
  );
  if (!debt || body.amount > debt.amount) {
    throw new UserError("The balances just changed. Check them and try again.");
  }
  return allocatePayment(debt.parts, body.amount);
}

export async function undoSettlement(
  groupId: string,
  settlementIds: string[],
): ActionResult<void> {
  return runForUser("undo settlement", async (userId, repos) => {
    const me = await assertGroupMembers(repos.groups, groupId, userId);
    for (const settlementId of settlementIds) {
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
      if (!(await repos.expenses.softDeleteSettlement(settlementId))) {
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
    }
  });
}

/** The receiver says if the money arrived. If not, the payment is removed. */
export async function answerPayment(
  groupId: string,
  settlementIds: string[],
  received: boolean,
): ActionResult<void> {
  let payment: { fromId: string; toId: string; cents: number } | undefined;
  const result = await runForUser("answer payment", async (userId, repos) => {
    const me = await assertGroupMembers(repos.groups, groupId, userId);
    for (const settlementId of settlementIds) {
      const [item] = await repos.expenses.getSettlementItems(
        groupId,
        settlementId,
      );
      if (!item) throw new UserError("This payment was already removed.");
      if (item.toMemberId !== me.id) {
        throw new UserError("Only the person who was paid can confirm this.");
      }
      if (item.confirmedAt) {
        throw new UserError("You already confirmed this payment.");
      }
      const period = await assertOpenPeriod(
        repos.groups,
        groupId,
        item.periodId,
      );
      const saved = received
        ? await repos.expenses.confirmSettlement(settlementId)
        : await repos.expenses.softDeleteSettlement(settlementId);
      if (!saved) throw new UserError("This payment was already answered.");

      payment = {
        fromId: item.fromMemberId,
        toId: me.id,
        cents: (payment?.cents ?? 0) + Math.round(Number(item.amount) * 100),
      };
      await repos.log.add(groupId, me.id, {
        action: received ? "settlement_confirmed" : "settlement_declined",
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
  if (result.error === null && !received && payment) {
    const { fromId, toId, cents } = payment;
    sendLater(() => notifyPayer({ groupId, fromId, toId, amount: cents / 100 }));
  }
  return result;
}

export async function setMonthClosed(
  groupId: string,
  periodId: string,
  closed: boolean,
): ActionResult<void> {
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
