import type { UserGroup } from "@/types/groups";
import { BottomNav } from "@/ui/shared/navigation/bottom-nav";
import { Sidebar } from "@/ui/shared/navigation/sidebar";
import { TopNavbar } from "@/ui/shared/navigation/top-navbar";
import type { ReactNode } from "react";

interface DashboardLayoutProps {
  groups: UserGroup[];
  activeGroupId: string | null;
  children: ReactNode;
}

export function DashboardLayout({
  groups,
  activeGroupId,
  children,
}: DashboardLayoutProps) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar groups={groups} activeGroupId={activeGroupId} />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopNavbar groups={groups} activeGroupId={activeGroupId} />
        <main className="flex-1 px-4 pt-5 pb-28 lg:px-10 lg:pt-8 lg:pb-12">
          {children}
        </main>
        {groups.length > 0 && <BottomNav />}
      </div>
    </div>
  );
}
