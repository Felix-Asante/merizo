"use client";

import { cn } from "@/ui/utils";
import {
  calculateSplits,
  normalizeSplitsToTotal,
} from "@/utils/expense/split-calculator";
import { cleanAmountInput, formatMoney } from "@/utils/money";
import Link from "next/link";
import { useState } from "react";
import { Friend, FRIENDS, type FriendId } from "./friends";

const PEOPLE: FriendId[] = ["you", "maya", "leo", "ines", "sam"];

/** A bill visitors can split themselves, with the same maths as the app. */
export function SplitDemo() {
  const [amount, setAmount] = useState("96");
  const [ids, setIds] = useState<FriendId[]>(["you", "maya", "leo", "ines"]);

  const total = Number(amount) || 0;
  const shares = new Map(
    normalizeSplitsToTotal(
      calculateSplits(total, ids, "equal", {}),
      total,
    ).map((s) => [s.memberId, s.amount]),
  );
  const back = total - (shares.get("you") ?? 0);

  const toggle = (id: FriendId) =>
    setIds((current) =>
      PEOPLE.filter((p) =>
        p === id ? !current.includes(id) : current.includes(p),
      ),
    );

  return (
    <div className="receipt-edge rounded-t-2xl bg-white text-ink px-6 sm:px-8 pt-7 pb-10 tabular-nums">
      <p className="font-display text-2xl font-medium">Friday dinner</p>
      <p className="text-sm text-ink/70">Paid by you</p>

      <label className="mt-4 flex items-center gap-1 rounded-xl border-2 border-dashed border-ink/25 px-4 font-display text-5xl font-semibold focus-within:border-solid focus-within:border-ink transition-colors">
        <span className="text-ink/60">€</span>
        <input
          aria-label="Bill total in euros"
          inputMode="decimal"
          autoComplete="off"
          maxLength={7}
          value={amount}
          onChange={(e) => {
            const clean = cleanAmountInput(e.target.value);
            if (clean !== null) setAmount(clean);
          }}
          className="w-full min-w-0 bg-transparent py-3 outline-none"
        />
      </label>

      <div aria-hidden className="mt-5 -mr-1 flex h-3">
        {PEOPLE.map((id) => (
          <div
            key={id}
            className={cn(
              "basis-0 rounded-sm transition-[flex-grow,margin] duration-300 motion-reduce:transition-none",
              FRIENDS[id].bg,
              ids.includes(id) ? "grow mr-1" : "grow-0",
            )}
          />
        ))}
      </div>

      <fieldset className="mt-3">
        <legend className="sr-only">Who shares this bill</legend>
        {PEOPLE.map((id) => {
          const isIn = ids.includes(id);
          const isYou = id === "you";
          return (
            <label
              key={id}
              className={cn(
                "flex items-center gap-3 -mx-2 px-2 py-1.5 rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-ink",
                !isYou && "cursor-pointer hover:bg-ink/5",
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={isIn}
                disabled={isYou}
                onChange={() => toggle(id)}
              />
              <Friend
                id={id}
                hasTile
                className={cn(
                  "size-9 transition-[filter,opacity,scale] duration-200",
                  !isIn && "scale-85 grayscale opacity-40",
                )}
              />
              <span className={cn("flex-1", !isIn && "text-ink/65")}>
                {FRIENDS[id].name}
              </span>
              <span className={isIn ? "font-medium" : "text-ink/65"}>
                {isIn ? formatMoney(shares.get(id) ?? 0, "EUR") : "Not there"}
              </span>
            </label>
          );
        })}
      </fieldset>

      <p
        role="status"
        className="mt-3 flex items-baseline justify-between gap-3 border-t-2 border-dashed border-ink/20 pt-4 font-display text-xl font-semibold"
      >
        <span>You get back</span>
        <span className="text-3xl">{formatMoney(back, "EUR")}</span>
      </p>
      <Link
        href="/signup"
        className="mt-4 flex h-11 items-center justify-center rounded-[10px] border-2 border-ink font-medium hover:bg-ink hover:text-white transition-colors"
      >
        Split a real one
      </Link>
    </div>
  );
}
