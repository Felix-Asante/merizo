import { betterAuth } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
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
import { Logger } from "../logger";

const logger = new Logger("Auth");

const GROUP_ENDPOINTS = [
  "/organization/set-active",
  "/organization/get-full-organization",
];

/**
 * Better Auth doesn't know our rules: people who left keep their member row, and
 * joining needs approval. So the browser only gets the two endpoints the app
 * uses, and only for groups the person is still in.
 */
const guardGroupEndpoints = createAuthMiddleware(async (ctx) => {
  // Calls from our own server code have no request
  if (!ctx.path.startsWith("/organization/") || !ctx.request) return;

  const params = { ...ctx.query, ...ctx.body };
  if (!GROUP_ENDPOINTS.includes(ctx.path) || params.organizationSlug) {
    throw new APIError("NOT_FOUND");
  }

  const session = await getSessionFromCtx(ctx);
  const groupId =
    params.organizationId ?? session?.session.activeOrganizationId;
  if (!session || !groupId) return;
  const [membership] = await db
    .select({ id: schemas.member.id })
    .from(schemas.member)
    .where(
      and(
        eq(schemas.member.userId, session.user.id),
        eq(schemas.member.organizationId, groupId),
        isNull(schemas.member.leftAt),
      ),
    );
  if (!membership) throw new APIError("FORBIDDEN");
});

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      ...schemas,
      organization: schemas.group,
    },
  }),
  onAPIError: {
    onError: (error) => {
      if (error instanceof APIError && error.statusCode < 500) return;
      logger.error("Auth request failed", error as Error);
    },
  },
  logger: {
    // Failed emails only show up here
    log: (level, message, ...args) => {
      const error = args.find((arg) => arg instanceof Error);
      if (level === "error" && error) logger.error(message, error);
      else console[level](`[Auth] ${message}`, ...args);
    },
  },
  // Send after responding, so timing doesn't reveal which emails have accounts
  advanced: { backgroundTasks: { handler: (task) => after(task) } },
  // Would skip the guess limit and the email in our changePassword action
  disabledPaths: ["/change-password"],
  hooks: { before: guardGroupEndpoints },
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
