"use client";

import { cn } from "@/ui/utils";
import { ArrowLeftIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

export function PageNavbar({
  title,
  hasBack,
  children,
}: {
  title: string;
  /**
   * For pages opened from another page, not from the main navigation.
   * "phone" is for pages that only the sidebar links to.
   */
  hasBack?: boolean | "phone";
  /** Shown on the right. */
  children?: ReactNode;
}) {
  const router = useRouter();

  return (
    <header className="flex items-center gap-2 min-h-10 mb-6 lg:mb-8">
      {hasBack && (
        <button
          type="button"
          aria-label="Go back"
          onClick={() => router.back()}
          className={cn(
            "p-2 -ml-2 rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors",
            hasBack === "phone" && "lg:hidden",
          )}
        >
          <ArrowLeftIcon className="size-5" />
        </button>
      )}
      <h1 className="flex-1 min-w-0 text-3xl font-medium truncate">{title}</h1>
      {children}
    </header>
  );
}
