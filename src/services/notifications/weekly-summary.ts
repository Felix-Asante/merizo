import { expenseRepo } from "@/lib/db/pg/drizzle/expense-repo";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { notificationRepo } from "@/lib/db/pg/drizzle/notification-repo";
import { sendEmails, type EmailMessage } from "@/lib/email";
import { getGroupUrl, getOptOutText } from "@/lib/email/payment-emails";
import { computeUserBalance, getPaymentsToConfirm } from "@/lib/settlement-engine";
import { describeWeek, getWeekStart } from "@/utils/weekly-summary";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
// The most Resend takes at once
const BATCH_SIZE = 100;

async function loadGroup(groupId: string, since: Date) {
  const [group, balances, newExpenses] = await Promise.all([
    groupRepo.getById(groupId),
    expenseRepo.getMemberBalances(groupId),
    notificationRepo.countExpensesSince(groupId, since),
  ]);
  return { group, balances, newExpenses };
}

async function buildSummary(
  user: { id: string; email: string },
  getGroup: (id: string) => ReturnType<typeof loadGroup>,
): Promise<EmailMessage | null> {
  const rows: { id: string; title: string; text: string }[] = [];
  for (const { id } of await groupRepo.getUserGroups(user.id)) {
    const me = await groupRepo.getActiveMember(id, user.id);
    const { group, balances, newExpenses } = await getGroup(id);
    if (!me || !group) continue;
    const unconfirmed = await expenseRepo.getSettlementHistory(id, me.id);
    const text = describeWeek(
      computeUserBalance(balances, me.id),
      newExpenses,
      getPaymentsToConfirm(unconfirmed, me.id).length,
      group.currency,
    );
    if (text) rows.push({ id, title: group.name, text });
  }
  if (rows.length === 0) return null;

  return {
    to: user.email,
    subject: "Your week on Merizo",
    heading: "Your weekly summary",
    body: "Here's where you stand in your groups.",
    rows,
    action: { label: "Open Merizo", url: getGroupUrl(rows[0].id) },
    footer: getOptOutText(),
  };
}

/**
 * Emails everyone who hasn't had this week's summary. Safe to run again: a run
 * that failed or was missed on Monday is picked up by the next one.
 * shortcut: people are handled one by one in a single request, use a queue when
 * a run gets close to the host's time limit.
 */
export async function sendWeeklySummaries(now = new Date()) {
  const weekStart = getWeekStart(now);
  const since = new Date(now.getTime() - WEEK_MS);
  const cache = new Map<string, ReturnType<typeof loadGroup>>();
  const getGroup = (id: string) => {
    const group = cache.get(id) ?? loadGroup(id, since);
    cache.set(id, group);
    return group;
  };

  let sent = 0;
  while (true) {
    const users = await notificationRepo.claimSummaries(weekStart, BATCH_SIZE);
    if (users.length === 0) return sent;
    try {
      const messages: EmailMessage[] = [];
      for (const user of users) {
        const message = await buildSummary(user, getGroup);
        if (message) messages.push(message);
      }
      if (messages.length > 0) await sendEmails(messages);
      sent += messages.length;
    } catch (error) {
      await notificationRepo.releaseSummaries(users.map((u) => u.id));
      throw error;
    }
  }
}
