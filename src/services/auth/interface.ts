import type {
  LoginSchemaInput,
  SignupSchemaInput,
} from "@/validation/auth-validation";
import { authClient } from "@/lib/auth/client";
import type { User } from "@/types/users";

export interface AuthInterface {
  signup: (body: SignupSchemaInput, inviteCode: string | null) => Promise<void>;
  sendVerificationEmail: (
    email: string,
    inviteCode: string | null,
  ) => Promise<void>;
  logout: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
  login: (body: LoginSchemaInput) => Promise<User>;
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
}

export type AuthClient = typeof authClient;
