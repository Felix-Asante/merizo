import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins";
import { asc, eq } from "drizzle-orm";
import { after } from "next/server";

import db from "../db/pg";
import * as schemas from "../db/pg/drizzle/schemas";
import { sendEmails } from "../email";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      ...schemas,
      organization: schemas.group,
    },
  }),
  // Send after responding, so timing doesn't reveal which emails have accounts
  advanced: { backgroundTasks: { handler: (task) => after(task) } },
  // There is no safe way to leave a group yet: shared expenses point at the member
  disabledPaths: ["/organization/leave", "/organization/remove-member"],
  databaseHooks: {
    session: {
      create: {
        // A new login has no active group, so pick the first one joined
        before: async (session) => {
          const [membership] = await db
            .select({ groupId: schemas.member.organizationId })
            .from(schemas.member)
            .where(eq(schemas.member.userId, session.userId))
            .orderBy(asc(schemas.member.createdAt))
            .limit(1);
          return {
            data: { ...session, activeOrganizationId: membership?.groupId },
          };
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // requireEmailVerification: false,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) =>
      sendEmails([
        {
          to: user.email,
          subject: "Reset your Merizo password",
          heading: "Reset your password",
          body: "We received a request to reset your password. This link works once and expires in 1 hour.",
          action: { label: "Choose a new password", url },
          footer:
            "If you didn't ask for this, you can ignore this email. Your password won't change.",
        },
      ]),
  },
  plugins: [
    organization({
      schema: {
        organization: {
          additionalFields: {
            inviteCode: {
              type: "string",
              required: true,
              unique: true,
              input: true,
              returned: true,
            },
            currency: {
              type: "string",
              required: true,
              unique: false,
              input: true,
              returned: true,
            },
            type: {
              type: "string",
              required: false,
              input: true,
              returned: true,
            },
          },
        },
      },
    }),
  ],
});
