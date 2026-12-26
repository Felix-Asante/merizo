import { CleanupRepo } from "@/lib/db/pg/drizzle/cleanup-repo";
import { recurringRepo } from "@/lib/db/pg/drizzle/recurring-repo";
import { withTransaction } from "@/lib/db/pg/drizzle/transaction";
import { Logger } from "@/lib/logger";
import { addDueExpenses } from "@/services/expenses/recurring";
import { toDateString } from "@/services/expenses/save-expense";
import { sendWeeklySummaries } from "@/services/notifications/weekly-summary";
import { createHash, timingSafeEqual } from "node:crypto";

const logger = new Logger("DailyJob");
const hash = (text: string) => createHash("sha256").update(text).digest();

export const maxDuration = 60;

/** Called once a day by the host's scheduler, with CRON_SECRET. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(hash(given), hash(`Bearer ${secret}`))) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const erased = await withTransaction((tx) =>
      new CleanupRepo(tx).eraseOldData(new Date()),
    );
    // Before the summary, so it counts them
    for (const id of await recurringRepo.listDueGroups(toDateString(new Date()))) {
      await addDueExpenses(id);
    }
    return Response.json({
      erased,
      summariesSent: await sendWeeklySummaries(),
    });
  } catch (error) {
    logger.error("Daily job failed", error as Error);
    return new Response("Failed", { status: 500 });
  }
}
