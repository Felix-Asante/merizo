import { cn } from "@/ui/utils";

/** A coin cut in half, with the halves sliding apart. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={cn("size-8 shrink-0", className)}
    >
      <g transform="rotate(35 16 16)">
        <path d="M14.9 1.5a13 13 0 0 0 0 26Z" className="fill-lime-500" />
        <path d="M17.1 4.5a13 13 0 0 1 0 26Z" className="fill-lime-200" />
      </g>
    </svg>
  );
}
