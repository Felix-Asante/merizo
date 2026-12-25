"use client";

import { useCurrentUser } from "@/hooks/api/use-current-user";
import { AppBrand } from "@/ui/shared/app-brand";
import { UserAvatar } from "@/ui/shared/avatar";

export function TopNavbar() {
  const { currentUser } = useCurrentUser();

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between px-4 h-14 bg-background/80 backdrop-blur-lg border-b border-border/50 lg:hidden">
      <AppBrand />
      <UserAvatar name={currentUser?.name ?? ""} size="sm" />
    </header>
  );
}
