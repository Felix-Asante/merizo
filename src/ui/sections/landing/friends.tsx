import { cn } from "@/ui/utils";

/** The people on the public page, in the app's colors for people. */
export const FRIENDS = {
  you: { name: "You", bg: "bg-night", fill: "fill-night", skin: "#f0c39b", hair: "#2a1a12" },
  maya: { name: "Maya", bg: "bg-rose-600", fill: "fill-rose-600", skin: "#8d5a3a", hair: "#1c1210" },
  leo: { name: "Leo", bg: "bg-cyan-600", fill: "fill-cyan-600", skin: "#f3cfae", hair: "#b5562a" },
  ines: { name: "Ines", bg: "bg-violet-600", fill: "fill-violet-600", skin: "#d99c6c", hair: "#3b2417" },
  sam: { name: "Sam", bg: "bg-amber-600", fill: "fill-amber-600", skin: "#5f3b26", hair: "#120c0a" },
} as const;

export type FriendId = keyof typeof FRIENDS;

/** Drawn behind the head, then in front of it. */
const HAIR: Record<FriendId, { back?: string; front: string }> = {
  you: { front: "M29 41c-3-18 8-26 22-26 15 0 23 9 20 26-4-9-11-13-20-13-10 0-18 4-22 13Z" },
  maya: {
    back: "M22 45c0-20 12-31 28-31s28 11 28 31c0 14 2 24-6 28H28c-8-4-6-14-6-28Z",
    front: "M30 43c2-14 10-19 20-19s18 5 20 19c-8-3-14-7-18-13-4 6-12 11-22 13Z",
  },
  leo: { front: "M29 40c-5-7-1-13 4-14-1-7 7-11 12-8 4-6 14-5 16 1 7-2 13 5 10 11 3 3 2 8 0 10-5-7-12-10-21-10s-17 3-21 10Z" },
  ines: {
    back: "M62 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
    front: "M29 42c-2-17 9-25 21-25s23 8 21 25c-3-10-11-15-21-15s-18 5-21 15Z",
  },
  sam: { front: "M31 36c-1-13 8-19 19-19s20 6 19 19c-5-6-11-8-19-8s-14 2-19 8Z" },
};

/** A smiling head and shoulders. Without a tile, it can peek over an edge. */
export function Friend({
  id,
  hasTile,
  className,
}: {
  id: FriendId;
  hasTile?: boolean;
  className?: string;
}) {
  const { fill, skin, hair, bg } = FRIENDS[id];
  const { back, front } = HAIR[id];

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn("shrink-0", hasTile && ["rounded-[24%]", bg], className)}
    >
      {back && <path d={back} fill={hair} />}
      <path
        d="M10 104c0-22 16-31 40-31s40 9 40 31Z"
        className={hasTile ? "fill-white/90" : fill}
      />
      <path d="M41 60h18v14c0 11-18 11-18 0Z" fill={skin} />
      <path d="M41 66c5 5 13 5 18 0v4c-5 5-13 5-18 0Z" opacity=".18" />
      <ellipse cx="50" cy="45" rx="20" ry="23" fill={skin} />
      <path d={front} fill={hair} />
      <g fill="#1a120e">
        <circle cx="42.5" cy="45" r="2.4" />
        <circle cx="57.5" cy="45" r="2.4" />
      </g>
      <path d="M41 53c4 10 14 10 18 0Z" fill="#fff" stroke="#1a120e" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
