import { cn } from "@/ui/utils";

const BILLS = [
  {
    emoji: "🏕️",
    title: "Camping trip",
    total: "360.00",
    share: "120.00",
    people: ["Leo", "Ines", "Sam"],
    className: "-rotate-6 translate-y-5 lg:translate-y-10 brightness-85",
  },
  {
    emoji: "🍕",
    title: "Friday dinner",
    total: "96.00",
    share: "24.00",
    people: ["Maya", "Leo", "Ines", "Sam"],
    className: "z-10 -mx-2 lg:-mx-3",
  },
  {
    emoji: "🎁",
    title: "Birthday gift",
    total: "75.00",
    share: "25.00",
    people: ["Sam", "Leo", "Ines"],
    className: "rotate-6 translate-y-5 lg:translate-y-10 brightness-85",
  },
];

const COLORS: Record<string, string> = {
  Maya: "bg-rose-600",
  Leo: "bg-cyan-600",
  Ines: "bg-violet-600",
  Sam: "bg-amber-600",
};

/** Example bills, each split between friends. Runs off the bottom of its box. */
export function BillPile({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("flex justify-center items-start select-none", className)}
    >
      {BILLS.map((bill) => (
        <div
          key={bill.title}
          className={cn(
            "receipt-edge shrink-0 w-32 sm:w-44 xl:w-52 rounded-t-xl bg-paper text-ink px-3.5 pt-4 pb-8 sm:px-5 lg:pt-6 lg:pb-10 tabular-nums",
            bill.className,
          )}
        >
          <p className="text-2xl lg:text-4xl leading-none">{bill.emoji}</p>
          <p className="mt-2 lg:mt-3 text-xs sm:text-sm lg:text-base font-medium whitespace-nowrap">
            {bill.title}
          </p>
          <p className="font-display text-2xl lg:text-3xl font-semibold">
            {bill.total}
          </p>
          <ul className="mt-3 pt-3 lg:mt-4 lg:pt-4 border-t-2 border-dashed border-ink/20 space-y-2 lg:space-y-3">
            {bill.people.map((name) => (
              <li
                key={name}
                className="flex items-center gap-2 text-xs lg:text-sm"
              >
                <span
                  className={cn("size-4 lg:size-5 rounded-md", COLORS[name])}
                />
                <span className="flex-1">{name}</span>
                <span className="font-medium">{bill.share}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
