import { authClient } from "@/lib/auth/client";
import { getJoinPath } from "@/utils/group/join-path";
import { UserError } from "@/utils/errors/user-error";
import type { AuthClient, AuthInterface } from "./interface";

const FRIENDLY_MESSAGES: Record<string, string> = {
  INVALID_ORIGIN:
    "You can't sign in from this web address. Please open the app from its usual link.",
  INVALID_TOKEN:
    "This reset link has expired or was already used. Please request a new one.",
};

const getVerifiedPath = (inviteCode: string | null) =>
  inviteCode ? getJoinPath(inviteCode, "/email-verified") : "/email-verified";

export const isEmailNotVerified = (error: unknown) =>
  error instanceof Error &&
  (error.cause as { code?: string } | undefined)?.code === "EMAIL_NOT_VERIFIED";

function toFriendlyError(error: {
  code?: string;
  message?: string;
  status?: number;
}) {
  const message =
    FRIENDLY_MESSAGES[error.code ?? ""] ||
    error.message ||
    "Something went wrong. Please try again.";
  // With a status, the server answered and already reported what went wrong there
  return new (error.status ? UserError : Error)(message, { cause: error });
}

export function createAuthService(client: AuthClient): AuthInterface {
  return {
    async signup(body, inviteCode) {
      const { error } = await client.signUp.email({
        email: body.email,
        password: body.password,
        name: body.name,
        callbackURL: getVerifiedPath(inviteCode),
      });
      if (error) throw toFriendlyError(error);
    },

    async sendVerificationEmail(email, inviteCode) {
      const { error } = await client.sendVerificationEmail({
        email,
        callbackURL: getVerifiedPath(inviteCode),
      });
      if (error) throw toFriendlyError(error);
    },

    async logout() {
      const { error } = await client.signOut();
      if (error) throw toFriendlyError(error);
    },

    async updateName(name) {
      const { error } = await client.updateUser({ name });
      if (error) throw toFriendlyError(error);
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
