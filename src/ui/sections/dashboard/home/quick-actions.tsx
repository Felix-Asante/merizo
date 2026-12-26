import { cn } from "@/ui/utils";
import {
  ChartColumnIcon,
  PlusIcon,
  RepeatIcon,
  UserPlusIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

const TILE =
  "flex flex-1 sm:flex-none sm:w-30 flex-col items-center gap-2 px-1 py-3 rounded-2xl bg-card hover:bg-accent transition-colors";

interface QuickActionsProps {
  /** Left out in a new group, where the guide has Invite and Add expense. */
  onInvite?: () => void;
}

/** Includes the pages that don't fit in the bottom bar on phones. */
export function QuickActions({ onInvite }: QuickActionsProps) {
  return (
    <div className="flex gap-2 sm:gap-3">
      {onInvite && (
        <Link href="/expenses" className={TILE}>
          <TileContent
            icon={PlusIcon}
            label="Add expense"
            color="bg-primary/15 text-primary"
          />
        </Link>
      )}
      <Link href="/spending" className={TILE}>
        <TileContent
          icon={ChartColumnIcon}
          label="Spending"
          color="bg-positive/15 text-positive"
        />
      </Link>
      <Link href="/recurring" className={TILE}>
        <TileContent
          icon={RepeatIcon}
          label="Recurring"
          color="bg-blue-500/15 text-blue-400"
        />
      </Link>
      {onInvite && (
        <button type="button" onClick={onInvite} className={TILE}>
          <TileContent
            icon={UserPlusIcon}
            label="Invite"
            color="bg-violet-500/15 text-violet-400"
          />
        </button>
      )}
    </div>
  );
}

function TileContent({
  icon: Icon,
  label,
  color,
}: {
  icon: LucideIcon;
  label: string;
  color: string;
}) {
  return (
    <>
      <span
        className={cn(
          "flex items-center justify-center size-11 rounded-[10px]",
          color,
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className="text-xs font-medium text-center">{label}</span>
    </>
  );
}
