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

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-sidebar border-t pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        <NavTab href="/" icon={HouseIcon} label="Home" />
        <NavTab href="/activity" icon={ReceiptTextIcon} label="Activity" />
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
}: {
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  const isActive = usePathname() === href;

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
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
