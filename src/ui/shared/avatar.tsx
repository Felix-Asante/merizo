"use client";

import { cn } from "@/ui/utils";
import { usePersonColor } from "./people-colors";

interface UserAvatarProps {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

// Shaped like the people in the bill illustration
const sizeMap = {
  sm: "size-8 rounded-lg text-xs",
  md: "size-10 rounded-[10px] text-sm",
  lg: "size-12 rounded-xl text-base",
};

const COLORS = [
  "bg-cyan-800 text-cyan-100",
  "bg-rose-800 text-rose-100",
  "bg-amber-800 text-amber-100",
  "bg-violet-800 text-violet-100",
  "bg-teal-800 text-teal-100",
  "bg-orange-800 text-orange-100",
  "bg-fuchsia-800 text-fuchsia-100",
  "bg-sky-800 text-sky-100",
];

export function UserAvatar({ name, size = "md", className }: UserAvatarProps) {
  const getColor = usePersonColor();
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
        "flex items-center justify-center font-medium shrink-0",
        COLORS[getColor(name)],
        sizeMap[size],
        className,
      )}
    >
      {initials}
    </div>
  );
}
