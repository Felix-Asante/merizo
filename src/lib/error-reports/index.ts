import type { ErrorEvent, EventHint, ExhaustiveDataCollection } from "@sentry/nextjs";

const NOT_ERRORS = [
  // Counts visits
  "BrowserSession",
  "ProcessSession",
  "BrowserTracing",
  "Breadcrumbs",
  "CultureContext",
];

const removePersonalData = (text: string) =>
  text
    // Database errors list the values that were being saved
    .replace(/\nparams:[\s\S]*/, "")
    .replace(/(invalid input [^:]*: )[\s\S]*/, "$1[removed]")
    // Links can hold invite codes and reset tokens
    .replace(/https?:\/\/\S+/g, "[link]")
    .replace(/[^\s"'<(]+@[^\s"'>),]+/g, "[email]");

/** Keeps what's needed to fix the error, and nothing about who hit it. */
export function cleanReport(event: ErrorEvent, hint: EventHint) {
  if ((hint.originalException as Error)?.name === "UserError") return null;

  const page = event.request?.url && new URL(event.request.url, "http://x");
  // Only the first part: the rest can hold ids and codes
  if (page) event.tags = { ...event.tags, page: `/${page.pathname.split("/")[1]}` };

  delete event.request;
  delete event.user;
  delete event.breadcrumbs;
  delete event.extra;
  delete event.server_name;
  delete event.transaction;
  delete event.contexts?.nextjs?.request_path;

  if (event.message) event.message = removePersonalData(event.message);
  for (const exception of event.exception?.values ?? []) {
    if (exception.value) exception.value = removePersonalData(exception.value);
    for (const frame of exception.stacktrace?.frames ?? []) {
      // Scripts inside the page itself are named after its full address
      if (/^https?:(?!.*\/_next\/)/.test(frame.filename ?? "")) {
        frame.filename = "[page]";
        delete frame.abs_path;
      }
    }
  }
  return event;
}

export const errorReportOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: false, response: false },
    httpBodies: [],
    urlQueryParams: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    mcp: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    stackFrameVariables: false,
    frameContextLines: 5,
  } satisfies ExhaustiveDataCollection,
  integrations: <T extends { name: string }>(defaults: T[]) =>
    defaults.filter(({ name }) => !NOT_ERRORS.includes(name)),
  maxBreadcrumbs: 0,
  sendClientReports: false,
  tracePropagationTargets: [],
  beforeSend: cleanReport,
};
