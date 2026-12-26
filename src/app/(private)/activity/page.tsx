import { getActiveOrganizationId } from "@/lib/auth/server";
import { getActivityPageData } from "@/services/activity/activity-actions";
import { buttonVariants } from "@/ui/base/button";
import { ActivityFilters } from "@/ui/sections/dashboard/activity/activity-filters";
import { ActivityList } from "@/ui/sections/dashboard/activity/activity-list";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import Link from "next/link";
import { redirect } from "next/navigation";

type Params = Partial<Record<"member" | "month" | "q" | "page", string>>;

export default async function ActivityRoute({
  searchParams,
}: {
  searchParams: Promise<Record<keyof Params, string | string[] | undefined>>;
}) {
  const groupId = await getActiveOrganizationId();
  if (!groupId) redirect("/");

  const raw = await searchParams;
  const text = (key: keyof Params) =>
    typeof raw[key] === "string" ? raw[key].trim() || undefined : undefined;
  const filters = { member: text("member"), month: text("month"), q: text("q") };
  const page = Math.min(Math.max(1, Number(text("page")) | 0), 1e6);
  const hasFilters = Object.values(filters).some(Boolean);

  const data = await getActivityPageData(groupId, {
    memberId: filters.member,
    periodId: filters.month,
    search: filters.q,
    page,
  });

  const pageLink = (to: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value);
    }
    params.set("page", String(to));
    return `/activity?${params}`;
  };
  const button = buttonVariants({ variant: "outline", size: "sm" });

  return (
    <div className="max-w-3xl mx-auto">
      <PageNavbar title="Activity">
        <nav
          aria-label="More activity"
          className="flex gap-4 text-sm text-muted-foreground [&>a]:transition-colors [&>a:hover]:text-foreground"
        >
          <Link href="/spending">Spending</Link>
          <Link href="/recurring">Recurring</Link>
          <Link href="/history">History</Link>
        </nav>
      </PageNavbar>

      <ActivityFilters
        members={data.members}
        periods={data.periods}
        values={filters}
      >
        {data.items.length > 0 ? (
          <ActivityList
            items={data.items}
            currentMemberId={data.currentMemberId}
          />
        ) : (
          <div className="rounded-2xl bg-card py-10 px-4 text-center">
            <p className="text-sm font-medium mb-1">
              {hasFilters ? "Nothing matches" : "No activity yet"}
            </p>
            <p className="text-xs text-muted-foreground mb-4">
              {hasFilters
                ? "Try another person, month or search."
                : "Expenses and payments will appear here."}
            </p>
            <Link href={hasFilters ? "/activity" : "/expenses"} className={button}>
              {hasFilters ? "Clear filters" : "Add expense"}
            </Link>
          </div>
        )}

        {data.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            {page > 1 && (
              <Link href={pageLink(page - 1)} className={button}>
                Newer
              </Link>
            )}
            <span className="text-xs text-muted-foreground">
              Page {page} of {data.totalPages}
            </span>
            {page < data.totalPages && (
              <Link href={pageLink(page + 1)} className={button}>
                Older
              </Link>
            )}
          </div>
        )}
      </ActivityFilters>
    </div>
  );
}
