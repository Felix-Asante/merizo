import db from "@/lib/db/pg";
import { AccountRepo } from "@/lib/db/pg/drizzle/account-repo";
import { UserError } from "@/utils/errors/user-error";

const MINUTE_MS = 60 * 1000;

const LIMITS = {
  "password-check": {
    max: 5,
    windowMs: 15 * MINUTE_MS,
    message: "Too many attempts. Try again in 15 minutes.",
  },
  // One email address from one place
  login: {
    max: 10,
    windowMs: 15 * MINUTE_MS,
    message: "Too many attempts. Try again in 15 minutes.",
  },
  // The same address from everywhere. High, so a stranger can't easily lock someone out
  "login-anywhere": {
    max: 100,
    windowMs: 60 * MINUTE_MS,
    message: "Too many attempts. Try again in an hour.",
  },
  // Opening an invite and joining with it count separately
  "group-code": {
    max: 30,
    windowMs: 15 * MINUTE_MS,
    message: "Too many attempts. Try again in 15 minutes.",
  },
  "create-group": {
    max: 10,
    windowMs: 24 * 60 * MINUTE_MS,
    message: "You've created a lot of groups today. Try again tomorrow.",
  },
  "create-expense": {
    max: 100,
    windowMs: 60 * MINUTE_MS,
    message: "You've added a lot of expenses. Try again in an hour.",
  },
};

type Limit = keyof typeof LIMITS;

const repo = new AccountRepo(db);

/**
 * Throws when someone does this too often. Call it before the work and outside
 * its transaction: parallel tries can't get around it, and failed ones count.
 */
export async function checkLimit(name: Limit, who: string) {
  const { max, windowMs, message } = LIMITS[name];
  if ((await repo.countAttempt(`${name}:${who}`, windowMs)) > max) {
    throw new UserError(message);
  }
}

export async function resetLimit(name: Limit, who: string) {
  await repo.clearAttempts(`${name}:${who}`);
}
