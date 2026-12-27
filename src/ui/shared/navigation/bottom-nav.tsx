"use client";

import { cn } from "@/ui/utils";
import {
  HandCoinsIcon,
  HouseIcon,
  PlusIcon,
  ReceiptTextIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isInSection } from "./is-in-section";

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-sidebar border-t pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        <NavTab
          href="/home"
          icon={HouseIcon}
          label="Home"
          subPages={["/spending", "/recurring"]}
        />
        <NavTab
          href="/activity"
          icon={ReceiptTextIcon}
          label="Activity"
          subPages={["/history"]}
        />
        <Link
          href="/expenses"
          aria-label="Add expense"
          className="flex items-center justify-center"
        >
          <span className="flex items-center justify-center size-12 rounded-2xl bg-primary text-primary-foreground transition-transform active:scale-95">
            <PlusIcon className="size-6" />
          </span>
        </Link>
        <NavTab href="/settle" icon={HandCoinsIcon} label="Settle up" />
        <NavTab href="/group" icon={UsersIcon} label="Group" />
      </div>
    </nav>
  );
}

function NavTab({
  href,
  icon: Icon,
  label,
  subPages = [],
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  /** Pages opened from this one. They keep it highlighted. */
  subPages?: string[];
}) {
  const pathname = usePathname();
  const isActive = isInSection(pathname, [href, ...subPages]);

  return (
    <Link
      href={href}
      aria-current={pathname === href ? "page" : isActive || undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-1 text-xs transition-colors",
        isActive ? "text-foreground font-medium" : "text-muted-foreground",
      )}
    >
      <Icon className={cn("size-5", isActive && "text-primary")} />
      {label}
    </Link>
  );
}
