import type { ActivityLogAction, ActivityLogEntry } from "@/types/activity-log";
import { cn } from "@/ui/utils";
import { describeLogEntry, formatDate } from "@/utils/activity-log";
import {
  BanIcon,
  CheckIcon,
  CrownIcon,
  HandCoinsIcon,
  LinkIcon,
  LockIcon,
  LockOpenIcon,
  LogOutIcon,
  PencilIcon,
  PlusIcon,
  RepeatIcon,
  ShieldIcon,
  Trash2Icon,
  Undo2Icon,
  UserMinusIcon,
  UserPlusIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { UserAvatar } from "./avatar";

const ICONS: Record<ActivityLogAction, LucideIcon> = {
  expense_added: PlusIcon,
  expense_edited: PencilIcon,
  expense_deleted: Trash2Icon,
  recurring_edited: PencilIcon,
  recurring_stopped: BanIcon,
  settlement_recorded: HandCoinsIcon,
  settlement_undone: Undo2Icon,
  settlement_confirmed: CheckIcon,
  settlement_declined: XIcon,
  month_closed: LockIcon,
  month_reopened: LockOpenIcon,
  guest_added: UserPlusIcon,
  member_joined: UserPlusIcon,
  member_left: LogOutIcon,
  member_removed: UserMinusIcon,
  admin_added: ShieldIcon,
  admin_removed: ShieldIcon,
  ownership_transferred: CrownIcon,
  group_edited: PencilIcon,
  group_deleted: Trash2Icon,
  invite_link_reset: LinkIcon,
};

const REMOVALS: ActivityLogAction[] = [
  "expense_deleted",
  "settlement_undone",
  "settlement_declined",
  "member_removed",
  "group_deleted",
];

interface ActivityLogListProps {
  entries: ActivityLogEntry[];
  members: { id: string; name: string }[];
  currency: string;
  /** For lists that already have the day as their heading. */
  hideDate?: boolean;
}

export function ActivityLogList({
  entries,
  members,
  currency,
  hideDate,
}: ActivityLogListProps) {
  const names = new Map(members.map((m) => [m.id, m.name]));

  return (
    <ul className="divide-y divide-border">
      {entries.map((entry) => {
        const { text, changes } = describeLogEntry(entry, names, currency);
        const Icon = ICONS[entry.action];
        return (
          <li key={entry.id} className="flex gap-4 py-4">
            {entry.data.isAutomatic ? (
              <span className="flex items-center justify-center size-10 shrink-0 rounded-[10px] bg-muted text-muted-foreground">
                <RepeatIcon className="size-5" />
              </span>
            ) : (
              <span className="relative size-10 shrink-0">
                <UserAvatar name={names.get(entry.actorId) ?? "Someone"} />
                <span
                  className={cn(
                    "absolute -right-1.5 -bottom-1.5 flex items-center justify-center size-5 rounded-full bg-muted ring-2 ring-card",
                    REMOVALS.includes(entry.action) && "text-negative",
                  )}
                >
                  <Icon className="size-3" />
                </span>
              </span>
            )}
            <div className="flex-1 min-w-0 self-center text-sm">
              <p className="break-words">{text}</p>
              {!hideDate && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDate(entry.createdAt)}
                </p>
              )}
              {changes.length > 0 && (
                <ul className="mt-2 space-y-1 rounded-[10px] bg-muted/50 px-3 py-2">
                  {changes.map(({ label, from, to }) => (
                    <li key={label} className="break-words">
                      <span className="text-muted-foreground">
                        {to ? `${label}: ${from} → ` : label}
                      </span>
                      {to && <span className="font-medium">{to}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
