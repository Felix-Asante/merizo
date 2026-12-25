import { authClient } from "@/lib/auth/client";
import type { AuthClient, AuthInterface } from "./interface";

function toFriendlyError(error: { code?: string; message?: string }) {
  const message =
    error.code === "INVALID_ORIGIN"
      ? "You can't sign in from this web address. Please open the app from its usual link."
      : error.message || "Something went wrong. Please try again.";
  return new Error(message, { cause: error });
}

export function createAuthService(client: AuthClient): AuthInterface {
  return {
    async signup(body) {
      const { data, error } = await client.signUp.email({
        email: body.email,
        password: body.password,
        name: body.name,
      });

      if (error) {
        throw toFriendlyError(error);
      }

      return data!.user;
    },

    async login(body) {
      const { data, error } = await client.signIn.email({
        email: body.email,
        password: body.password,
      });

      if (error) {
        throw toFriendlyError(error);
      }

      return data!.user;
    },
  };
}

export const authService = createAuthService(authClient);
