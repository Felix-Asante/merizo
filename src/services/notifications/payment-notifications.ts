import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { notificationRepo } from "@/lib/db/pg/drizzle/notification-repo";
import {
  sendPaymentDeclinedEmail,
  sendPaymentToConfirmEmail,
} from "@/lib/email/payment-emails";

const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_HOUR = 5;

type Payment = {
  groupId: string;
  fromId: string;
  toId: string;
  amount: number;
};

/** Asks the receiver if the money arrived. */
export async function notifyReceiver({ groupId, fromId, toId, amount }: Payment) {
  const [group, members, receiver, recent] = await Promise.all([
    groupRepo.getById(groupId),
    groupRepo.getGroupMembers(groupId),
    notificationRepo.getRecipient(toId),
    notificationRepo.countPaymentsSince(
      fromId,
      toId,
      new Date(Date.now() - HOUR_MS),
    ),
  ]);
  // Recording and undoing over and over shouldn't fill someone's inbox
  if (!group || !receiver?.wantsPayments || recent > MAX_PER_HOUR) return;
  await sendPaymentToConfirmEmail({
    to: receiver.email,
    name: members.find((m) => m.id === fromId)?.name ?? "Someone",
    amount,
    group,
  });
}

/** Tells the payer that their payment was removed. */
export async function notifyPayer({ groupId, fromId, toId, amount }: Payment) {
  const [group, members, payer] = await Promise.all([
    groupRepo.getById(groupId),
    groupRepo.getGroupMembers(groupId),
    notificationRepo.getRecipient(fromId),
  ]);
  if (!group || !payer?.wantsPayments) return;
  await sendPaymentDeclinedEmail({
    to: payer.email,
    name: members.find((m) => m.id === toId)?.name ?? "Someone",
    amount,
    group,
  });
}
