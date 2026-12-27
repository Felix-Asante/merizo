import db from "@/lib/db/pg";
import { Logger } from "@/lib/logger";
import { sql } from "drizzle-orm";

const logger = new Logger("Health");
const TIMEOUT_MS = 5000;

export const dynamic = "force-dynamic";

/** For uptime monitors: says if the app can reach its database. */
export async function GET() {
  let timer: NodeJS.Timeout | undefined;
  try {
    // An unreachable database could otherwise leave this hanging
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error("The database took too long")),
        TIMEOUT_MS,
      );
    });
    await Promise.race([db.execute(sql`SELECT 1`), timeout]);
    return Response.json({ status: "ok" });
  } catch (error) {
    logger.error("Health check failed", error as Error);
    return Response.json({ status: "down" }, { status: 503 });
  } finally {
    clearTimeout(timer);
  }
}
