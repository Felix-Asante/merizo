import { getAppUrl } from "@/config/env";
import { formatMoney } from "@/utils/money";
import { sendEmails } from "./index";

type PaymentEmail = {
  to: string;
  /** The other person. */
  name: string;
  amount: number;
  group: { id: string; name: string; currency: string };
};

/** Opens Settle up in the right group, whichever was open last. */
export const getGroupUrl = (groupId: string) =>
  new URL(`/open/${groupId}`, getAppUrl()).href;

export const getOptOutText = () =>
  `You can turn these emails off in your profile: ${new URL("/profile", getAppUrl()).href}`;

export const sendPaymentToConfirmEmail = (p: PaymentEmail) =>
  sendEmails([
    {
      to: p.to,
      subject: "Did you get this payment?",
      heading: `${p.name} paid you ${formatMoney(p.amount, p.group.currency)}`,
      body: `${p.name} recorded this payment in "${p.group.name}". Confirm it once the money has reached you, or say you didn't get it.`,
      action: { label: "Answer in Merizo", url: getGroupUrl(p.group.id) },
      footer: getOptOutText(),
    },
  ]);

export const sendPaymentDeclinedEmail = (p: PaymentEmail) =>
  sendEmails([
    {
      to: p.to,
      subject: "A payment wasn't received",
      heading: `${p.name} didn't get your ${formatMoney(p.amount, p.group.currency)}`,
      body: `${p.name} said this payment in "${p.group.name}" never arrived, so it was removed and you owe it again. If you did send it, check with them.`,
      action: { label: "Open Settle up", url: getGroupUrl(p.group.id) },
      footer: getOptOutText(),
    },
  ]);

export const sendReminderEmail = (p: PaymentEmail) =>
  sendEmails([
    {
      to: p.to,
      subject: "A reminder to settle up",
      heading: `You owe ${p.name} ${formatMoney(p.amount, p.group.currency)}`,
      body: `${p.name} sent you a friendly reminder about "${p.group.name}". Already paid? Record it in Merizo and they'll be asked to confirm.`,
      action: { label: "Settle up", url: getGroupUrl(p.group.id) },
      footer: getOptOutText(),
    },
  ]);
