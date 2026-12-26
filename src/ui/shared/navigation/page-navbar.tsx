"use client";

import { ArrowLeftIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

export function PageNavbar({
  title,
  children,
}: {
  title: string;
  /** Shown on the right. */
  children?: ReactNode;
}) {
  const router = useRouter();

  return (
    <nav className="flex items-center gap-3 mb-6">
      <button
        type="button"
        aria-label="Go back"
        onClick={() => router.back()}
        className="p-2 -ml-2 rounded-xl hover:bg-accent transition-colors"
      >
        <ArrowLeftIcon className="size-5" />
      </button>
      <h1 className="flex-1 text-lg font-semibold">{title}</h1>
      {children}
    </nav>
  );
}
