import { authClient } from "@/lib/auth/client";
import type { AuthClient, AuthInterface } from "./interface";

const FRIENDLY_MESSAGES: Record<string, string> = {
  INVALID_ORIGIN:
    "You can't sign in from this web address. Please open the app from its usual link.",
  INVALID_TOKEN:
    "This reset link has expired or was already used. Please request a new one.",
};

function toFriendlyError(error: { code?: string; message?: string }) {
  const message =
    FRIENDLY_MESSAGES[error.code ?? ""] ||
    error.message ||
    "Something went wrong. Please try again.";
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

    async requestPasswordReset(email) {
      const { error } = await client.requestPasswordReset({
        email,
        redirectTo: "/reset-password",
      });
      if (error) throw toFriendlyError(error);
    },

    async resetPassword(token, newPassword) {
      const { error } = await client.resetPassword({ token, newPassword });
      if (error) throw toFriendlyError(error);
    },
  };
}

export const authService = createAuthService(authClient);
