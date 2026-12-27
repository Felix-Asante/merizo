import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import { assertEnv } from "@/config/env";
import { errorReportOptions } from "@/lib/error-reports";

export function register() {
  assertEnv();
  if (process.env.NEXT_RUNTIME !== "nodejs" || !errorReportOptions.dsn) return;

  const client = Sentry.init({
    ...errorReportOptions,
    includeServerName: false,
    integrations: (defaults) => [
      ...errorReportOptions.integrations(defaults),
      // Would count visits too
      Sentry.httpIntegration({ sessions: false }),
    ],
  });
  // Serverless hosts can stop right after the response, before the report is sent
  client?.on("preprocessEvent", () => {
    try {
      after(() => Sentry.flush(2000));
    } catch {
      // Not inside a request, so nothing stops early
    }
  });
}

export const onRequestError: typeof Sentry.captureRequestError = async (
  ...args
) => {
  Sentry.captureRequestError(...args);
  await Sentry.flush(2000);
};
