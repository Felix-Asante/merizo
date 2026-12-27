"use client";

import { useCurrentUser } from "@/hooks/api/use-current-user";
import type { UserGroup } from "@/types/groups";
import { AppBrand } from "@/ui/shared/app-brand";
import { UserAvatar } from "@/ui/shared/avatar";
import Link from "next/link";
import { GroupSwitcher } from "./group-switcher";

interface TopNavbarProps {
  groups: UserGroup[];
  activeGroupId: string | null;
}

export function TopNavbar({ groups, activeGroupId }: TopNavbarProps) {
  const { currentUser } = useCurrentUser();

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-3 px-3 h-16 bg-background/90 backdrop-blur-md border-b lg:hidden">
      {groups.length > 0 ? (
        <GroupSwitcher groups={groups} activeGroupId={activeGroupId} />
      ) : (
        <AppBrand className="px-2" />
      )}
      <Link href="/profile" aria-label="Profile" className="p-1 shrink-0">
        <UserAvatar name={currentUser?.name ?? ""} size="sm" />
      </Link>
    </header>
  );
}
