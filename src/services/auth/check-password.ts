import { auth } from "@/lib/auth";
import { UserError } from "@/utils/errors/user-error";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { checkLimit, resetLimit } from "./rate-limit";

/** Throws unless this is the signed-in user's password. Limits guessing. */
export async function checkPassword(userId: string, password: string) {
  await checkLimit("password-check", userId);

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
  await resetLimit("password-check", userId);
}
