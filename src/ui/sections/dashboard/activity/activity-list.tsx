import type { ActivityItem as ActivityItemData } from "@/types/expenses";
import { ActivityItem } from "@/ui/shared/activity-item";
import { formatMonth } from "@/utils/activity-log";

interface ActivityListProps {
  items: ActivityItemData[];
  currentMemberId: string;
}

/** Expects items sorted by date, and puts each month under its own heading. */
export function ActivityList({ items, currentMemberId }: ActivityListProps) {
  const months = new Map<string, ActivityItemData[]>();
  for (const item of items) {
    const month = item.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), item]);
  }

  return (
    <div className="space-y-5">
      {[...months].map(([month, monthItems]) => (
        <section key={month}>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">
            {formatMonth(month)}
          </h2>
          <div className="rounded-2xl bg-card border border-border/50 overflow-hidden divide-y divide-border">
            {monthItems.map((item) => (
              <ActivityItem
                key={item.id}
                item={item}
                currentMemberId={currentMemberId}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
