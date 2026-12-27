import { getActiveOrganizationId } from "@/lib/auth/server";
import { getHistoryPageData } from "@/services/activity/history-actions";
import type { ActivityLogEntry } from "@/types/activity-log";
import { buttonVariants } from "@/ui/base/button";
import { ActivityLogList } from "@/ui/shared/activity-log-list";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { formatDate } from "@/utils/activity-log";
import { HistoryIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

const toDay = (date: Date) => date.toISOString().slice(0, 10);

function getDayLabel(day: string) {
  const now = new Date();
  if (day === toDay(now)) return "Today";
  if (day === toDay(new Date(now.getTime() - 864e5))) return "Yesterday";
  return formatDate(day);
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const groupId = await getActiveOrganizationId();
  if (!groupId) redirect("/home");

  const page = Math.min(Math.max(1, Number((await searchParams).page) | 0), 1e6);
  const { entries, hasMore, members, currency } = await getHistoryPageData(
    groupId,
    page,
  );
  const days = new Map<string, ActivityLogEntry[]>();
  for (const entry of entries) {
    const day = toDay(entry.createdAt);
    days.set(day, [...(days.get(day) ?? []), entry]);
  }
  const link = buttonVariants({ variant: "outline", size: "sm" });

  return (
    <div className="max-w-3xl mx-auto">
      <PageNavbar title="Change history" hasBack />
      {days.size > 0 ? (
        <div className="space-y-8">
          {[...days].map(([day, dayEntries]) => (
            <section key={day}>
              <h2 className="text-lg font-medium mb-3">{getDayLabel(day)}</h2>
              <div className="rounded-2xl bg-card px-5">
                <ActivityLogList
                  entries={dayEntries}
                  members={members}
                  currency={currency}
                  hideDate
                />
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="rounded-2xl bg-night px-6 py-12 text-center">
          <HistoryIcon className="size-8 mx-auto text-primary" />
          <h2 className="mt-4 text-2xl font-semibold">No changes yet</h2>
          <p className="mt-2 max-w-sm mx-auto text-foreground/75 text-pretty">
            Expenses, payments and changes to the group are listed here, with
            who made them.
          </p>
        </section>
      )}
      <div className="flex justify-center gap-2 pt-6">
        {page > 1 && (
          <Link href={`/history?page=${page - 1}`} className={link}>
            Newer
          </Link>
        )}
        {hasMore && (
          <Link href={`/history?page=${page + 1}`} className={link}>
            Older
          </Link>
        )}
      </div>
    </div>
  );
}
