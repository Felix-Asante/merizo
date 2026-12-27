"use server";

import { sendReminderEmail } from "@/lib/email/payment-emails";
import { combineSuggestions } from "@/lib/settlement-engine";
import { assertGroupMembers } from "@/services/expenses/guards";
import {
  runGroupAction,
  type ActionResult,
} from "@/services/groups/run-group-action";
import { UserError } from "@/utils/errors/user-error";

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_BETWEEN = 3;

/** Emails someone what they owe the current member. */
export async function remindToPay(
  groupId: string,
  debtorId: string,
): ActionResult {
  return runGroupAction("send reminder", async (user, repos) => {
    const { groups, expenses, notifications } = repos;
    const me = await assertGroupMembers(groups, groupId, user.id, [debtorId]);
    const [group, balances, periods, debtor] = await Promise.all([
      groups.getById(groupId),
      expenses.getMemberBalances(groupId),
      groups.getGroupPeriods(groupId),
      notifications.getRecipient(debtorId),
    ]);
    const debt = combineSuggestions(balances, periods).find(
      (s) => s.from === debtorId && s.to === me.id,
    );
    if (!debt) throw new UserError("They don't owe you anything anymore.");
    if (!debtor) throw new UserError("They don't have an account yet.");
    if (!debtor.wantsPayments) {
      throw new UserError(`${debtor.name} turned these emails off.`);
    }

    const since = new Date(Date.now() - DAYS_BETWEEN * DAY_MS);
    if (!(await notifications.claimReminder(me.id, debtorId, since))) {
      throw new UserError(
        `You already reminded ${debtor.name} in the last ${DAYS_BETWEEN} days.`,
      );
    }
    // Before the transaction ends, so a failed email can be tried again
    await sendReminderEmail({
      to: debtor.email,
      name: user.name,
      amount: debt.amount,
      group,
    });
  });
}
