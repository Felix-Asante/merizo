import Image from "next/image";
import type { ComponentProps } from "react";
import laptop from "./app-laptop.webp";
import phone from "./app-phone.webp";
import { Chatter } from "./chatter";

const QUESTIONS: ComponentProps<typeof Chatter>["lines"] = [
  { id: "maya", text: "Who paid for the taxi?" },
  { id: "leo", text: "I'll pay you back later!" },
  { id: "sam", text: "Didn't I already pay you?" },
  { id: "ines", text: "I made a spreadsheet…" },
];

/** Friends arguing about money, popping up from behind the real app. */
export function AppPreview() {
  return (
    <div className="relative">
      <Chatter lines={QUESTIONS} />

      <div className="relative">
        <div className="hidden sm:block rounded-3xl bg-ink p-2.5 shadow-2xl shadow-ink/30">
          <Image
            src={laptop}
            alt="Merizo's Home page. Alex is owed €250.50 by four people after a weekend away, with a list of recent expenses."
            sizes="(min-width: 1152px) 1088px, 95vw"
            className="w-full rounded-2xl"
          />
        </div>
        <div className="mx-auto max-w-72 rounded-[2.75rem] bg-ink p-2.5 shadow-2xl shadow-ink/40 sm:absolute sm:mx-0 sm:right-6 lg:right-12 sm:-bottom-14 sm:w-[27%] sm:border-4 sm:border-paper">
          <Image
            src={phone}
            alt="The Settle up page on a phone, with what each friend owes and buttons to remind them or settle."
            sizes="288px"
            className="w-full rounded-[2.1rem]"
          />
        </div>
      </div>
    </div>
  );
}
