import { getAppUrl } from "@/config/env";
import { sendEmails } from "./index";

export async function sendJoinRequestEmail(
  to: string[],
  request: { userName: string; userEmail: string; groupName: string },
) {
  if (to.length === 0) return;
  await sendEmails(
    to.map((email) => ({
      to: email,
      subject: "Someone wants to join your group on Merizo",
      heading: `Join request for ${request.groupName}`,
      body: `${request.userName} (${request.userEmail}) wants to join "${request.groupName}". They can't see anything in the group until an admin approves.`,
      action: {
        label: "Review request",
        url: new URL("/group", getAppUrl()).href,
      },
      footer: `You get this email because you're an admin of ${request.groupName}.`,
    })),
  );
}

export const sendJoinApprovedEmail = (
  to: string,
  groupName: string,
  url: string,
) =>
  sendEmails([
    {
      to,
      subject: "You're in on Merizo",
      heading: `Welcome to ${groupName}`,
      body: `Your request to join "${groupName}" was approved. You can now see and add expenses.`,
      action: { label: "Open Merizo", url },
      footer: "You get this email because you asked to join this group.",
    },
  ]);
