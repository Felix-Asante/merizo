import type { ActivityLogEntry } from "@/types/activity-log";
import { describeLogEntry, formatDate } from "@/utils/activity-log";

interface ActivityLogListProps {
  entries: ActivityLogEntry[];
  members: { id: string; name: string }[];
  currency: string;
}

export function ActivityLogList({
  entries,
  members,
  currency,
}: ActivityLogListProps) {
  const names = new Map(members.map((m) => [m.id, m.name]));

  return (
    <ul className="divide-y divide-border">
      {entries.map((entry) => {
        const { text, changes } = describeLogEntry(entry, names, currency);
        return (
          <li key={entry.id} className="py-3 text-sm">
            <p className="break-words">{text}</p>
            {changes.map((change) => (
              <p
                key={change}
                className="text-xs text-muted-foreground mt-1 break-words"
              >
                {change}
              </p>
            ))}
            <p className="text-xs text-muted-foreground mt-1">
              {formatDate(entry.createdAt)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
