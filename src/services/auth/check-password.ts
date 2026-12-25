import { auth } from "@/lib/auth";
import { AccountRepo } from "@/lib/db/pg/drizzle/account-repo";
import db from "@/lib/db/pg";
import { UserError } from "@/utils/errors/user-error";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";

const MAX_ATTEMPTS = 5;

/** Throws unless this is the signed-in user's password. Limits guessing. */
export async function checkPassword(userId: string, password: string) {
  const repo = new AccountRepo(db);
  // Counted before checking, so parallel guesses can't get around the limit
  if ((await repo.countPasswordAttempt(userId)) > MAX_ATTEMPTS) {
    throw new UserError("Too many attempts. Try again in 15 minutes.");
  }

  try {
    await auth.api.verifyPassword({
      body: { password },
      headers: await headers(),
    });
  } catch (error) {
    if (error instanceof APIError) {
      throw new UserError("Your password is incorrect.");
    }
    throw error;
  }
  await repo.clearPasswordAttempts(userId);
}
