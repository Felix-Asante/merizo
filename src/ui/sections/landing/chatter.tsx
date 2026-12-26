"use client";

import { cn } from "@/ui/utils";
import { motion } from "framer-motion";
import { Friend, type FriendId } from "./friends";

/** Friends talking, popping up from behind whatever comes next. */
export function Chatter({
  lines,
}: {
  /** The third is left out on phones, the fourth on tablets too. */
  lines: { id: FriendId; text: string }[];
}) {
  return (
    <div className="flex items-end justify-around px-2 sm:px-8 lg:px-14">
      {lines.map(({ id, text }, i) => (
        <motion.div
          key={id}
          initial={{ y: 70 }}
          whileInView={{ y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{
            type: "spring",
            stiffness: 260,
            damping: 16,
            delay: i * 0.12,
          }}
          className={cn(
            "flex flex-col items-center",
            i === 2 && "max-sm:hidden",
            i === 3 && "max-lg:hidden",
          )}
        >
          <p
            className={cn(
              "relative max-w-36 sm:max-w-44 rounded-2xl bg-white text-ink px-4 py-2.5 text-center text-sm sm:text-base font-medium shadow-lg shadow-ink/10",
              "after:absolute after:left-1/2 after:-bottom-1.5 after:size-4 after:-translate-x-1/2 after:rotate-45 after:rounded-xs after:bg-white",
              i % 2 === 0 ? "mb-3 sm:mb-7" : "mb-3",
            )}
          >
            {text}
          </p>
          <Friend id={id} className="size-28 sm:size-36 -mb-5" />
        </motion.div>
      ))}
    </div>
  );
}
