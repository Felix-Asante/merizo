import { cn } from "@/ui/utils";

interface UserAvatarProps {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
};

const COLORS = [
  "bg-lime-900 text-lime-200",
  "bg-sky-900 text-sky-200",
  "bg-amber-900 text-amber-200",
  "bg-rose-900 text-rose-200",
  "bg-violet-900 text-violet-200",
  "bg-teal-900 text-teal-200",
  "bg-orange-900 text-orange-200",
  "bg-fuchsia-900 text-fuchsia-200",
];

/** The same name always gets the same color. */
export function getAvatarColorIndex(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return hash % COLORS.length;
}

export function UserAvatar({ name, size = "md", className }: UserAvatarProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      // The name is always written next to it, or on the link around it
      aria-hidden
      className={cn(
        "rounded-full flex items-center justify-center font-medium shrink-0",
        COLORS[getAvatarColorIndex(name)],
        sizeMap[size],
        className,
      )}
    >
      {initials}
    </div>
  );
}
