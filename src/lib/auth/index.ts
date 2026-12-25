import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins";
import { and, asc, eq, isNull } from "drizzle-orm";
import { after } from "next/server";

import db from "../db/pg";
import * as schemas from "../db/pg/drizzle/schemas";
import {
  sendExistingAccountEmail,
  sendPasswordChangedEmail,
  sendResetPasswordEmail,
  sendVerificationEmail,
} from "../email/auth-emails";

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
  disabledPaths: [
    // There is no safe way to leave a group yet: shared expenses point at the member
    "/organization/leave",
    "/organization/remove-member",
    // Would skip the guess limit and the email in our changePassword action
    "/change-password",
  ],
  databaseHooks: {
    session: {
      create: {
        // A new login has no active group, so pick the first one joined
        before: async (session) => {
          const [membership] = await db
            .select({ groupId: schemas.member.organizationId })
            .from(schemas.member)
            .where(
              and(
                eq(schemas.member.userId, session.userId),
                isNull(schemas.member.leftAt),
              ),
            )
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
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) => sendResetPasswordEmail(user.email, url),
    onPasswordReset: async ({ user }) => {
      after(() => sendPasswordChangedEmail(user.email));
    },
    onExistingUserSignUp: ({ user }) => sendExistingAccountEmail(user.email),
  },
  emailVerification: {
    autoSignInAfterVerification: true,
    sendVerificationEmail: ({ user, url }) =>
      sendVerificationEmail(user.email, url),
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
