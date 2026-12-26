"use client";

import { motion } from "framer-motion";

const HALVES = [
  { d: "M15.9 3a13 13 0 0 0 0 26Z", className: "fill-lime-500", x: -7, y: -5 },
  { d: "M16.1 3a13 13 0 0 1 0 26Z", className: "fill-lime-200", x: 7, y: 5 },
];

/** The two halves of the logo coming together: everyone is even. */
export function Coin({ className }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      aria-hidden
      initial="apart"
      whileInView="together"
      viewport={{ once: true, amount: 0.8 }}
      className={className}
    >
      <g transform="rotate(35 16 16)">
        {HALVES.map(({ d, className, x, y }) => (
          <motion.path
            key={d}
            d={d}
            className={className}
            variants={{ apart: { x, y }, together: { x: 0, y: 0 } }}
            transition={{ type: "spring", stiffness: 120, damping: 12, delay: 0.2 }}
          />
        ))}
      </g>
    </motion.svg>
  );
}
