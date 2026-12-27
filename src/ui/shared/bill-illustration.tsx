"use client";

import { usePersonColor } from "./people-colors";

// Same order as the avatar colors, so people keep their color
const PERSON_COLORS = [
  "fill-cyan-600",
  "fill-rose-600",
  "fill-amber-600",
  "fill-violet-600",
  "fill-teal-600",
  "fill-orange-600",
  "fill-fuchsia-600",
  "fill-sky-600",
];

const MAX_SHARES = 5;
const LEFT = 46;
const WIDTH = 128;
const TEAR = 90;
const BOTTOM = 146;

/** A piece of paper with a zigzag bottom edge. */
function getSharePath(x: number, width: number) {
  const teeth = Math.max(2, Math.round(width / 10));
  const step = width / teeth / 2;
  const edge = Array.from(
    { length: teeth },
    () => `l${-step} 6l${-step} -6`,
  ).join("");
  return `M${x} ${TEAR}h${width}V${BOTTOM}${edge}Z`;
}

interface BillIllustrationProps {
  /** The bill tears into one share for each, up to five. */
  people: string[];
  /** Adds a check mark. */
  isPaid?: boolean;
  className?: string;
}

/** A bill split between the people in the group. */
export function BillIllustration({
  people,
  isPaid,
  className,
}: BillIllustrationProps) {
  const getColor = usePersonColor();
  const shares = people.slice(0, MAX_SHARES);
  const width = WIDTH / shares.length;
  const tile = Math.min(28, width - 6);

  return (
    <svg viewBox="0 0 220 170" aria-hidden className={className}>
      <path
        d={`M${LEFT} ${TEAR - 4}V22a8 8 0 0 1 8-8h${WIDTH - 16}a8 8 0 0 1 8 8v${TEAR - 26}Z`}
        className="fill-paper"
      />
      <g className="fill-ink">
        <rect x="62" y="28" width="46" height="6" rx="3" opacity=".35" />
        <rect x="62" y="44" width="72" height="14" rx="4" />
        <rect x="62" y="68" width="34" height="6" rx="3" opacity=".35" />
      </g>
      {isPaid && (
        <g>
          <circle cx="166" cy="24" r="17" className="fill-lime-500" />
          <path
            d="m158 24 6 6 11-12"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-lime-950"
          />
        </g>
      )}

      {shares.map((person, i) => {
        const x = LEFT + i * width;
        const center = x + width / 2;
        const fan = i - (shares.length - 1) / 2;
        return (
          <g
            key={i}
            transform={`translate(${fan * 7} 0) rotate(${fan * -4} ${center} ${TEAR})`}
          >
            <g
              className="motion-safe:animate-in fade-in slide-in-from-top-2 duration-500 fill-mode-backwards"
              style={{ animationDelay: `${200 + i * 100}ms` }}
            >
              <path d={getSharePath(x, width)} className="fill-paper" />
              <svg
                x={center - tile / 2}
                y={TEAR + 8}
                width={tile}
                height={tile}
                viewBox="0 0 32 32"
              >
                <rect
                  width="32"
                  height="32"
                  rx="8"
                  className={PERSON_COLORS[getColor(person)]}
                />
                <g className="fill-paper">
                  <circle cx="16" cy="13" r="5.5" />
                  <path d="M6 32c0-7 4-10 10-10s10 3 10 10Z" />
                </g>
              </svg>
              <rect
                x={center - tile / 2}
                y={TEAR + tile + 14}
                width={tile}
                height="5"
                rx="2.5"
                className="fill-ink"
                opacity=".35"
              />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
