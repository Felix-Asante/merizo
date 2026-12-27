"use client";

import { useCurrentUser } from "@/hooks/api/use-current-user";
import type { UserGroup } from "@/types/groups";
import { buttonVariants } from "@/ui/base/button";
import { AppBrand } from "@/ui/shared/app-brand";
import { UserAvatar } from "@/ui/shared/avatar";
import { cn } from "@/ui/utils";
import {
  ChartColumnIcon,
  HandCoinsIcon,
  HouseIcon,
  PlusIcon,
  ReceiptTextIcon,
  RepeatIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GroupSwitcher } from "./group-switcher";
import { isInSection } from "./is-in-section";

const navItems = [
  { href: "/home", icon: HouseIcon, label: "Home" },
  { href: "/activity", icon: ReceiptTextIcon, label: "Activity" },
  { href: "/spending", icon: ChartColumnIcon, label: "Spending" },
  { href: "/recurring", icon: RepeatIcon, label: "Recurring" },
  { href: "/settle", icon: HandCoinsIcon, label: "Settle up" },
  { href: "/group", icon: UsersIcon, label: "Group" },
];

interface SidebarProps {
  groups: UserGroup[];
  activeGroupId: string | null;
}

export function Sidebar({ groups, activeGroupId }: SidebarProps) {
  const pathname = usePathname();
  const { currentUser } = useCurrentUser();

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 h-dvh sticky top-0 border-r bg-sidebar p-4">
      <AppBrand className="px-2 py-1 mb-6" />

      {groups.length > 0 && (
        <>
          <GroupSwitcher
            groups={groups}
            activeGroupId={activeGroupId}
            className="mb-2"
          />
          <Link
            href="/expenses"
            className={buttonVariants({ className: "w-full h-11 mb-6" })}
          >
            <PlusIcon className="size-4" />
            Add expense
          </Link>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = isInSection(
                pathname,
                // History is opened from Activity
                item.href === "/activity" ? [item.href, "/history"] : [item.href],
              );
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={
                    pathname === item.href ? "page" : isActive || undefined
                  }
                  className={cn(
                    "flex items-center gap-3 h-11 px-3 rounded-[10px] text-base font-medium transition-colors",
                    isActive
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  )}
                >
                  <item.icon
                    className={cn("size-5", isActive && "text-primary")}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </>
      )}

      <Link
        href="/profile"
        aria-current={pathname === "/profile" ? "page" : undefined}
        className="mt-auto flex items-center gap-3 p-2 rounded-[10px] hover:bg-accent transition-colors"
      >
        <UserAvatar name={currentUser?.name ?? ""} size="sm" />
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-medium truncate">
            {currentUser?.name ?? ""}
          </span>
          <span className="block text-xs text-muted-foreground truncate">
            {currentUser?.email ?? ""}
          </span>
        </span>
      </Link>
    </aside>
  );
}
