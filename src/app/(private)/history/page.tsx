import { getActiveOrganizationId } from "@/lib/auth/server";
import { getHistoryPageData } from "@/services/activity/history-actions";
import { buttonVariants } from "@/ui/base/button";
import { ActivityLogList } from "@/ui/shared/activity-log-list";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const groupId = await getActiveOrganizationId();
  if (!groupId) redirect("/");

  const page = Math.min(Math.max(1, Number((await searchParams).page) | 0), 1e6);
  const { entries, hasMore, members, currency } = await getHistoryPageData(
    groupId,
    page,
  );
  const link = buttonVariants({ variant: "outline", size: "sm" });

  return (
    <div className="max-w-3xl mx-auto">
      <PageNavbar title="Change history" />
      <section className="rounded-2xl bg-card border border-border/50 px-4">
        {entries.length > 0 ? (
          <ActivityLogList
            entries={entries}
            members={members}
            currency={currency}
          />
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No changes recorded yet
          </p>
        )}
      </section>
      <div className="flex justify-center gap-2 pt-4">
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
