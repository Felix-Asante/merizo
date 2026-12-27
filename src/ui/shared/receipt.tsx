"use client";

import { getCategoryLabel, type CategoryId } from "@/config/constants";
import { cn } from "@/ui/utils";
import { formatDate } from "@/utils/activity-log";
import type { CSSProperties } from "react";
import { usePersonColor } from "./people-colors";

// Same order as the avatar colors, so people keep their color
const PERSON_COLORS = [
  "bg-cyan-600",
  "bg-rose-600",
  "bg-amber-600",
  "bg-violet-600",
  "bg-teal-600",
  "bg-orange-600",
  "bg-fuchsia-600",
  "bg-sky-600",
];

interface ReceiptProps {
  title: string;
  /** YYYY-MM-DD */
  date?: string;
  category?: CategoryId | null;
  total: string;
  /** What was paid in another currency. */
  original?: string;
  paidBy: string;
  lines: {
    id: string;
    /** What to call them, like "You". */
    label: string;
    /** Their real name, which decides their color. */
    name: string;
    amount: string;
    share: number;
  }[];
  note?: string | null;
  className?: string;
}

/** An expense as a paper receipt. */
export function Receipt({
  title,
  date,
  category,
  total,
  original,
  paidBy,
  lines,
  note,
  className,
}: ReceiptProps) {
  const getColor = usePersonColor();
  const shares = lines.filter((line) => line.share > 0);

  return (
    <article
      className={cn(
        "receipt-edge bg-paper text-ink rounded-t-xl px-6 pt-7 pb-10 tabular-nums",
        className,
      )}
    >
      <h2 className="text-2xl font-medium break-words text-balance">{title}</h2>
      {date && (
        <p className="mt-1 text-sm text-ink/70">
          {formatDate(date)}
          {category && ` · ${getCategoryLabel(category)}`}
        </p>
      )}

      <div className="@container mt-5">
        <p
          // Shrinks long amounts so they stay on one line
          style={{ "--length": total.length } as CSSProperties}
          className="text-[min(2.25rem,calc(150cqw/var(--length)))] leading-tight font-semibold whitespace-nowrap"
        >
          {total}
        </p>
      </div>
      {original && (
        <p className="mt-1 text-sm font-medium break-words">{original}</p>
      )}
      <p className="mt-1 text-sm text-ink/70">{paidBy}</p>

      {shares.length > 0 && (
        <div aria-hidden className="mt-6 flex gap-1 h-3">
          {shares.map((line) => (
            <div
              key={line.id}
              className={cn(
                "min-w-1 basis-0 rounded-sm transition-[flex-grow] duration-300 motion-reduce:transition-none",
                PERSON_COLORS[getColor(line.name)],
              )}
              style={{ flexGrow: line.share }}
            />
          ))}
        </div>
      )}

      <ul className="mt-6 pt-5 border-t-2 border-dashed border-ink/20 space-y-3">
        {lines.map((line) => (
          <li key={line.id} className="flex items-center gap-3 text-sm">
            <span
              aria-hidden
              className={cn(
                "size-5 shrink-0 rounded-md",
                PERSON_COLORS[getColor(line.name)],
              )}
            />
            <span className="flex-1 min-w-0 break-words">{line.label}</span>
            <span className="font-medium whitespace-nowrap">{line.amount}</span>
          </li>
        ))}
      </ul>

      {note && (
        <p className="mt-6 pt-5 border-t-2 border-dashed border-ink/20 text-sm break-words">
          {note}
        </p>
      )}
    </article>
  );
}
