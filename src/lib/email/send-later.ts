import { Logger } from "@/lib/logger";
import { after } from "next/server";

const logger = new Logger("Email");

/** Sends after responding. A failed email doesn't undo what the user did. */
export function sendLater(task: () => Promise<void>) {
  after(() =>
    task().catch((error) => logger.error("Failed to send email", error)),
  );
}
