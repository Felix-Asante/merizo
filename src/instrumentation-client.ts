import * as Sentry from "@sentry/nextjs";
import { errorReportOptions } from "@/lib/error-reports";

if (errorReportOptions.dsn) Sentry.init(errorReportOptions);
