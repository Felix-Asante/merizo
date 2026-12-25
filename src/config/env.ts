export function assertEnv(env = process.env) {
  const required = ["DATABASE_URL", "BETTER_AUTH_SECRET"];
  if (env.NODE_ENV === "production") {
    required.push("RESEND_API_KEY", "EMAIL_FROM");
  }
  const missing = required.filter((k) => !env[k]);
  if (!getAppUrl(env)) missing.push("BETTER_AUTH_URL");
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(", ")}. See .env.example.`,
    );
  }
}

/** Better Auth also reads the older NEXT_PUBLIC name. */
export function getAppUrl(env = process.env) {
  return env.BETTER_AUTH_URL || env.NEXT_PUBLIC_BETTER_AUTH_URL;
}
