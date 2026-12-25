import assert from "node:assert/strict";
import { test } from "node:test";
import { createAuthService } from "./auth-service";
import type { AuthClient } from "./interface";

const failingWith = (error: object) => {
  const email = async () => ({ data: null, error });
  return createAuthService({
    signIn: { email },
    signUp: { email },
  } as unknown as AuthClient);
};
const credentials = { email: "a@example.com", password: "x" };

test("a wrong web address gets a friendly message", async () => {
  const service = failingWith({ code: "INVALID_ORIGIN", message: "Invalid origin" });
  await assert.rejects(service.login(credentials), /usual link/);
  await assert.rejects(
    service.signup({ ...credentials, name: "A", confirmPassword: "x" }, null),
    /usual link/,
  );
});

test("other errors keep their message, or get a fallback", async () => {
  await assert.rejects(
    failingWith({ message: "Invalid email or password" }).login(credentials),
    /Invalid email or password/,
  );
  await assert.rejects(failingWith({}).login(credentials), /Something went wrong/);
});
