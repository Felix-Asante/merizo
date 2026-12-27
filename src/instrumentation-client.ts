import * as Sentry from "@sentry/nextjs";
import { errorReportOptions } from "@/lib/error-reports";
import { watchInstallPrompt } from "@/utils/install-prompt";

if (errorReportOptions.dsn) Sentry.init(errorReportOptions);

watchInstallPrompt();
