"use client";

import { useMediaQuery } from "@/ui/hooks/use-media-query";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useRef } from "react";
import { Friend, FRIENDS, type FriendId } from "./friends";

const COLUMN = 200;
const WIDTH = 176;
const STRIP = WIDTH / 3;
const TEAR = 150;
const PILE = 352;

const BILLS = [
  { title: "Cabin", total: "€240", payer: "You paid", share: "€80" },
  { title: "Dinner", total: "€90", payer: "Leo paid", share: "€30" },
  { title: "Taxi", total: "€30", payer: "Ines paid", share: "€10" },
];

const PEOPLE: { id: FriendId; result: string }[] = [
  { id: "you", result: "Gets €120 back" },
  { id: "leo", result: "Pays you €30" },
  { id: "ines", result: "Pays you €90" },
];

/** A piece of paper with a zigzag bottom edge. */
const STRIP_PATH = `M0 0h${STRIP}v104${`l${-STRIP / 10} 8l${-STRIP / 10} -8`.repeat(5)}Z`;

/** Tears off the bill, then moves to the pile of the person it belongs to. */
function Strip({
  bill,
  person,
  progress,
}: {
  bill: number;
  person: number;
  progress: MotionValue<number>;
}) {
  const start = 0.12 + (bill * 3 + person) * 0.025;
  const steps = [start, start + 0.12, start + 0.45];
  const fromX = 12 + bill * COLUMN + person * STRIP;
  const toX = 12 + person * COLUMN + bill * STRIP;
  const lean = (person - 1) * 12;

  const x = useTransform(progress, steps, [fromX, fromX + lean, toX]);
  const y = useTransform(progress, steps, [TEAR, TEAR + 30, PILE]);
  const rotate = useTransform(progress, steps, [0, -lean / 1.5, 0]);
  const friend = FRIENDS[PEOPLE[person].id];

  return (
    <motion.g style={{ x, y, rotate }}>
      <path
        d={STRIP_PATH}
        className={friend.fill}
        stroke="white"
        strokeWidth="2"
      />
      <text
        x={STRIP / 2}
        y="60"
        textAnchor="middle"
        className="fill-white font-display text-[22px] font-semibold"
      >
        {BILLS[bill].share}
      </text>
    </motion.g>
  );
}

function Result({
  person,
  progress,
}: {
  person: number;
  progress: MotionValue<number>;
}) {
  const start = 0.76 + person * 0.05;
  const scale = useTransform(progress, [start, start + 0.12], [0, 1]);
  return (
    <motion.g style={{ scale, x: 12 + person * COLUMN, y: 484 }}>
      <rect
        width={WIDTH}
        height="52"
        rx="14"
        className={person === 0 ? "fill-night" : "fill-white"}
      />
      <text
        x={WIDTH / 2}
        y="33"
        textAnchor="middle"
        className={`font-display text-[21px] font-semibold ${person === 0 ? "fill-lime-300" : "fill-ink"}`}
      >
        {PEOPLE[person].result}
      </text>
    </motion.g>
  );
}

/**
 * Three bills that tear into everyone's share while scrolling past. The text
 * next to it says the same, so this is only decoration.
 */
export function TearScene() {
  const ref = useRef<HTMLDivElement>(null);
  const isStill = useMediaQuery("(prefers-reduced-motion: reduce)");
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.75", "end 0.95"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 28 });
  const done = useMotionValue(1);
  const progress = isStill ? done : smooth;

  return (
    <div ref={ref} aria-hidden>
      <svg
        // Starts again with the right value when the setting is known
        key={String(isStill)}
        viewBox="0 0 600 545"
        className="w-full overflow-visible"
      >
        {PEOPLE.map(({ id }, i) => (
          <g key={id} transform={`translate(${12 + i * COLUMN} 0)`}>
            <svg x="0" y="280" width="64" height="64">
              <Friend id={id} />
            </svg>
            <text
              x="74"
              y="328"
              className="fill-ink font-display text-[24px] font-semibold"
            >
              {FRIENDS[id].name}
            </text>
            <rect
              y={PILE}
              width={WIDTH}
              height="112"
              rx="10"
              className="fill-ink/10"
            />
          </g>
        ))}
        {BILLS.map(({ title, total, payer }, i) => (
          <g key={title} transform={`translate(${12 + i * COLUMN} 0)`}>
            <path
              d={`M0 ${TEAR}V26a16 16 0 0 1 16-16h${WIDTH - 32}a16 16 0 0 1 16 16v${TEAR - 26}Z`}
              className="fill-white"
            />
            <g className="fill-ink">
              <text x="18" y="46" className="text-[19px]">
                {title}
              </text>
              <text
                x="18"
                y="92"
                className="font-display text-[42px] font-semibold"
              >
                {total}
              </text>
              <text x="18" y="124" opacity=".7" className="text-[17px]">
                {payer}
              </text>
            </g>
          </g>
        ))}
        {BILLS.map((bill, b) =>
          PEOPLE.map((person, p) => (
            <Strip
              key={bill.title + person.id}
              bill={b}
              person={p}
              progress={progress}
            />
          )),
        )}
        {PEOPLE.map(({ id }, i) => (
          <Result key={id} person={i} progress={progress} />
        ))}
      </svg>
    </div>
  );
}
