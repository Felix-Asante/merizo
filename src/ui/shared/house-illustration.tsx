import { getAvatarColorIndex } from "@/ui/shared/avatar";
import { cn } from "@/ui/utils";

// Same order as the avatar colors, so people keep their color
const PERSON_COLORS = [
  "fill-lime-600",
  "fill-sky-600",
  "fill-amber-600",
  "fill-rose-600",
  "fill-violet-600",
  "fill-teal-600",
  "fill-orange-600",
  "fill-fuchsia-600",
];

const WINDOWS = [
  { x: 60, y: 84 },
  { x: 128, y: 84 },
  { x: 60, y: 124 },
  { x: 128, y: 124 },
];

interface HouseIllustrationProps {
  /** Everyone gets a lit window, up to four. */
  people: string[];
  /** Adds the moon, stars and chimney smoke. */
  isNight?: boolean;
  className?: string;
}

/** The house from the logo, with the group living in it. */
export function HouseIllustration({
  people,
  isNight,
  className,
}: HouseIllustrationProps) {
  return (
    <svg viewBox="0 0 220 170" aria-hidden className={className}>
      {isNight && (
        <>
          <g className="fill-amber-100">
            <path d="M196 14a16 16 0 1 0 12 26 13 13 0 0 1-12-26Z" />
            <circle cx="24" cy="38" r="2" />
            <circle cx="52" cy="16" r="1.5" />
            <circle cx="14" cy="78" r="1.5" />
          </g>
          <g className="fill-lime-100/25">
            <circle cx="154" cy="14" r="6" />
            <circle cx="164" cy="4" r="4" />
          </g>
        </>
      )}

      <path d="M0 170c30-14 70-20 110-20s80 6 110 20Z" className="fill-lime-900" />

      <rect x="146" y="26" width="15" height="34" className="fill-lime-700" />
      <rect x="46" y="70" width="128" height="94" className="fill-lime-500" />
      <path
        d="M34 76 110 18l76 58"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="fill-lime-500 stroke-lime-700"
      />
      <circle
        cx="110"
        cy="54"
        r="9"
        className={people.length > 4 ? "fill-amber-200" : "fill-lime-800"}
      />
      <path d="M98 164v-26a12 12 0 0 1 24 0v26Z" className="fill-lime-900" />
      <circle cx="116" cy="146" r="1.75" className="fill-amber-200" />

      {WINDOWS.map((position, i) => {
        const person = people[i];
        return (
          <svg
            key={i}
            {...position}
            width="32"
            height="30"
            viewBox="0 0 32 30"
          >
            <rect width="32" height="30" rx="3" className="fill-lime-800" />
            {person !== undefined && (
              <g
                className="motion-safe:animate-in fade-in duration-500 fill-mode-backwards"
                style={{ animationDelay: `${200 + i * 150}ms` }}
              >
                <rect width="32" height="30" rx="3" className="fill-amber-200" />
                <g className={cn(PERSON_COLORS[getAvatarColorIndex(person)])}>
                  <circle cx="16" cy="13" r="6" />
                  <path d="M5 30c0-7 4-10 11-10s11 3 11 10Z" />
                </g>
              </g>
            )}
          </svg>
        );
      })}
    </svg>
  );
}
