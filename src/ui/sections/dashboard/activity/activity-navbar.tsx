"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function ActivityNavbar() {
  const router = useRouter();

  return (
    <nav className="flex items-center gap-3 mb-6">
      <button
        onClick={() => router.back()}
        className="p-2 -ml-2 rounded-xl hover:bg-accent transition-colors"
      >
        <ArrowLeftIcon className="size-5" />
      </button>
      <h1 className="flex-1 text-lg font-semibold">Activity</h1>
      <Link
        href="/history"
        className="text-sm text-primary font-medium hover:underline"
      >
        Change history
      </Link>
    </nav>
  );
}
