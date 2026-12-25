import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins";
import { asc, eq } from "drizzle-orm";

import db from "../db/pg";
import * as schemas from "../db/pg/drizzle/schemas";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      ...schemas,
      organization: schemas.group,
    },
  }),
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
