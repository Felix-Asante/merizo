export function assertEnv(env = process.env) {
  const missing = ["DATABASE_URL", "BETTER_AUTH_SECRET"].filter((k) => !env[k]);
  // Better Auth also reads the older NEXT_PUBLIC name
  if (!env.BETTER_AUTH_URL && !env.NEXT_PUBLIC_BETTER_AUTH_URL) {
    missing.push("BETTER_AUTH_URL");
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(", ")}. See .env.example.`,
    );
  }
}
