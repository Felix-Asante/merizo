"use client";

import { Input } from "@/ui/base/input";
import { cn } from "@/ui/utils";
import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition, type ReactNode } from "react";

interface ActivityFiltersProps {
  members: { id: string; name: string }[];
  periods: { id: string; label: string }[];
  values: { member?: string; month?: string; q?: string };
  children: ReactNode;
}

const SELECT =
  "h-11 min-w-0 rounded-[10px] border border-input bg-background px-3 text-sm";

/** Filters live in the URL, so they survive opening an expense and going back. */
export function ActivityFilters({
  members,
  periods,
  values,
  children,
}: ActivityFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  // "Clear filters" is a link, so the fields have to follow it
  const hasFilters = Object.values(values).some(Boolean);
  useEffect(() => {
    if (!hasFilters) formRef.current?.reset();
  }, [hasFilters]);

  const apply = () => {
    clearTimeout(timer.current);
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(formRef.current!)) {
      if (value) params.set(key, String(value));
    }
    startTransition(() => router.replace(`/activity?${params}`));
  };

  return (
    <>
      <form
        ref={formRef}
        action="/activity"
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
        className="grid gap-3 grid-cols-2 md:grid-cols-[1fr_12rem_12rem] mb-6"
      >
        <div className="relative col-span-2 md:col-span-1">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            name="q"
            aria-label="Search activity"
            defaultValue={values.q}
            placeholder="Search"
            className="h-11 rounded-[10px] pl-9"
            onChange={() => {
              clearTimeout(timer.current);
              timer.current = setTimeout(apply, 300);
            }}
          />
        </div>
          <select
            name="member"
            aria-label="Person"
            defaultValue={values.member}
            onChange={apply}
            className={SELECT}
          >
            <option value="">Everyone</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <select
            name="month"
            aria-label="Month"
            defaultValue={values.month}
            onChange={apply}
            className={SELECT}
          >
            <option value="">All months</option>
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
      </form>
      <div
        aria-busy={isPending}
        className={cn("transition-opacity", isPending && "opacity-50")}
      >
        {children}
      </div>
    </>
  );
}
