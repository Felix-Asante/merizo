import { buttonVariants } from "@/ui/base/button";
import { AppBrand } from "@/ui/shared/app-brand";
import { cn } from "@/ui/utils";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AppPreview } from "./app-preview";
import { LandingFooter } from "./footer";
import { Friend, FRIENDS } from "./friends";
import { SplitDemo } from "./split-demo";
import { CONTAINER, HEADING } from "./styles";
import { TearScene } from "./tear-scene";

const SPLITS = [
  { label: "Equally", parts: [1, 1, 1], values: ["€30", "€30", "€30"] },
  { label: "Exact amounts", parts: [42, 28, 20], values: ["€42", "€28", "€20"] },
  { label: "Percentages", parts: [50, 30, 20], values: ["50%", "30%", "20%"] },
  { label: "Shares", parts: [2, 1, 1], values: ["2", "1", "1"] },
];
const SPLIT_COLORS = ["bg-rose-600", "bg-cyan-600", "bg-violet-600"];

const INCLUDED = [
  "Groups for trips, homes and friends",
  "Every way to split, in 11 currencies",
  "Reminders and a weekly summary",
  "Spending charts and spreadsheets",
];

const QUESTIONS = [
  {
    question: "Does Merizo move the money?",
    answer:
      "No. You pay each other the way you already do, in cash or by bank transfer, then record it here. The person who got the money confirms it arrived.",
  },
  {
    question: "Do my friends need an account?",
    answer:
      "No. Add them by name and split bills with them right away. If they sign up later, they can take over their place in the group. Email reminders only reach friends who have joined.",
  },
  {
    question: "Is there an app?",
    answer:
      "Yes, and you don't need an app store for it. Use Merizo in any browser, or add it to your home screen and it opens like an app. On most phones, your Profile page shows you how.",
  },
  {
    question: "Who can see our expenses?",
    answer:
      "Only the people in your group. Someone who joins with the group's code has to be approved by an admin first.",
  },
  {
    question: "What if someone gets an amount wrong?",
    answer:
      "Whoever added the expense can fix or delete it. Every change is listed in the group's history, with who made it.",
  },
];

/** The app's green button turned around, so it stands out on light colors. */
const DARK_BUTTON = "bg-night text-lime-300 hover:bg-night/90";

function Feature({
  title,
  text,
  className,
  children,
}: {
  title: string;
  text: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={cn(
        "flex flex-col justify-between gap-8 rounded-3xl p-6 sm:p-9",
        className,
      )}
    >
      <div>
        <h3 className="font-display text-2xl sm:text-3xl font-medium text-balance">
          {title}
        </h3>
        <p className="mt-2 max-w-md text-pretty text-ink/75">{text}</p>
      </div>
      {children}
    </article>
  );
}

/** The public page, at "/". */
export function LandingPage() {
  return (
    <div className="bg-paper text-ink overflow-x-clip">
      <header className="sticky top-0 z-30 bg-paper">
        <div className={cn(CONTAINER, "flex items-center gap-2 h-16")}>
          <Link href="/" className="mr-auto rounded-lg">
            <AppBrand />
          </Link>
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "hover:bg-ink/10 hover:text-ink dark:hover:bg-ink/10",
            )}
          >
            Log in
          </Link>
          <Link href="/signup" className={cn(buttonVariants(), DARK_BUTTON)}>
            Sign up
          </Link>
        </div>
      </header>

      <main>
        <section
          className={cn(
            CONTAINER,
            "grid lg:grid-cols-[1.15fr_1fr] items-center gap-14 lg:gap-16 pt-8 sm:pt-12 pb-20 lg:pb-24",
          )}
        >
          <div>
            <h1 className="text-[clamp(2.5rem,11.5vw,4.75rem)] font-semibold leading-[0.98] tracking-tight">
              You paid for everyone.{" "}
              <span className="block">Now get it back.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg sm:text-xl text-ink/80 text-pretty">
              Add what you paid for a trip, a dinner, a gift or the rent.
              Merizo works out who owes whom.
            </p>
            <Link
              href="/signup"
              className={cn(
                buttonVariants({ size: "lg" }),
                DARK_BUTTON,
                "mt-8 w-full sm:w-auto h-14 sm:px-8 text-lg",
              )}
            >
              Create a free account
            </Link>
            <p className="mt-3 text-sm text-ink/75">
              Free. Add friends by name, even without an account.
              <span className="block">
                Works in your browser. No app store needed.
              </span>
            </p>
          </div>

          <div className="mx-auto w-full max-w-md">
            <div className="relative">
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 bottom-8 rounded-2xl bg-rose-500 origin-bottom -rotate-5 motion-safe:animate-[fan_700ms_cubic-bezier(.2,1.4,.4,1)]"
              />
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 bottom-8 rounded-2xl bg-lime-400 origin-bottom rotate-4 motion-safe:animate-[fan_700ms_cubic-bezier(.2,1.4,.4,1)]"
              />
              <div className="relative">
                <SplitDemo />
              </div>
            </div>
            <p className="mt-6 text-center text-sm text-ink/75 text-balance">
              Try it: change the total, or tap someone who wasn&apos;t there
            </p>
          </div>
        </section>

        <section className="overflow-hidden pb-28 sm:pb-36">
          <div className={CONTAINER}>
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className={HEADING}>End the group chat maths</h2>
              <p className="mt-4 text-lg text-ink/75 text-pretty">
                Everyone sees the same numbers: who paid, who owes, and what
                has been settled.
              </p>
            </div>
            <AppPreview />
          </div>
        </section>

        <section
          id="how-it-works"
          className="receipt-edge relative z-10 bg-primary scroll-mt-14"
        >
          <div
            className={cn(
              CONTAINER,
              "grid lg:grid-cols-[1fr_1.15fr] items-center gap-12 lg:gap-16 py-20 sm:py-28",
            )}
          >
            <div>
              <h2 className={cn(HEADING, "lg:text-6xl")}>
                Three bills.{" "}
                <span className="block">Only two payments.</span>
              </h2>
              <p className="mt-5 max-w-md text-lg text-ink/85 text-pretty">
                You, Leo and Ines went away for the weekend, and each of you
                paid for something. Merizo splits every bill and adds it all
                up. Leo pays you €30, Ines pays you €90, and you&apos;re even.
              </p>
            </div>
            <TearScene />
          </div>
        </section>

        <section
          id="features"
          className="-mt-2 bg-white py-20 sm:py-28 scroll-mt-14"
        >
          <div className={CONTAINER}>
            <h2 className={cn(HEADING, "max-w-2xl")}>
              Fair, even when the bill isn&apos;t
            </h2>
            <div className="mt-10 grid lg:grid-cols-5 gap-4">
              <Feature
                title="Start before anyone signs up"
                text="Add friends by name and split the first bill today. They can join later and keep their place."
                className="bg-amber-100 lg:col-span-2"
              >
                <ul className="flex flex-wrap gap-2">
                  {(["leo", "maya", "sam", "ines"] as const).map((id) => (
                    <li
                      key={id}
                      className="flex items-center gap-2.5 rounded-xl bg-white p-2 pr-4 font-medium"
                    >
                      <Friend id={id} hasTile className="size-9" />
                      {FRIENDS[id].name}
                    </li>
                  ))}
                  <li className="flex items-center gap-2 rounded-xl border-2 border-dashed border-ink/30 px-4 py-2 text-ink/75">
                    <PlusIcon aria-hidden className="size-4" />
                    Add by name
                  </li>
                </ul>
              </Feature>

              <Feature
                title="Not everyone had the steak"
                text="Split a bill equally, or by exact amounts, percentages or shares."
                className="bg-rose-100 lg:col-span-3"
              >
                <ul className="space-y-3">
                  {SPLITS.map(({ label, parts, values }) => (
                    <li
                      key={label}
                      className="grid sm:grid-cols-[8rem_1fr] sm:items-center gap-x-4 gap-y-1.5"
                    >
                      <span className="text-sm font-medium">{label}</span>
                      <span className="flex gap-1">
                        {parts.map((part, i) => (
                          <span
                            key={i}
                            style={{ flexGrow: part }}
                            className={cn(
                              "basis-0 rounded-lg px-3 py-2 font-medium text-white tabular-nums",
                              SPLIT_COLORS[i],
                            )}
                          >
                            {values[i]}
                          </span>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              </Feature>

              <Feature
                title="Let Merizo do the asking"
                text="One tap emails a friend who has joined, with the amount already in it."
                className="bg-violet-100 lg:col-span-3"
              >
                <div className="flex items-end gap-4">
                  <Friend
                    id="leo"
                    className="size-24 sm:size-36 -mb-6 sm:-mb-9 max-sm:-ml-3"
                  />
                  <div className="flex-1 rounded-2xl bg-white p-5">
                    <p className="font-display text-xl font-semibold">
                      You owe Maya €30.00
                    </p>
                    <p className="mt-1.5 text-sm text-ink/75 text-pretty">
                      Maya sent you a friendly reminder about “Weekend away”.
                    </p>
                    <span className="mt-4 inline-block rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white">
                      Settle up
                    </span>
                  </div>
                </div>
              </Feature>

              <Feature
                title="Paid in another currency?"
                text="Enter what the bill said. Everyone's balance stays in your group's currency."
                className="bg-cyan-100 lg:col-span-2"
              >
                <div className="receipt-edge rounded-t-xl bg-white p-5 pb-8 tabular-nums">
                  <p className="text-sm text-ink/75">Museum tickets</p>
                  <p className="font-display text-4xl font-semibold">€51.00</p>
                  <p className="mt-1 text-sm font-medium">
                    $60.00 (1 USD = 0.85 EUR)
                  </p>
                </div>
              </Feature>
            </div>
          </div>
        </section>

        <section id="cost" className="py-20 sm:py-28 scroll-mt-14">
          <div
            className={cn(
              CONTAINER,
              "grid lg:grid-cols-2 items-start gap-14 lg:gap-20",
            )}
          >
            <div className="receipt-edge rounded-t-2xl bg-white px-6 sm:px-10 pt-9 pb-12 tabular-nums">
              <h2 className={HEADING}>Free. Here&apos;s the receipt.</h2>
              <ul className="mt-8 space-y-3">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex justify-between gap-4">
                    <span>{item}</span>
                    <span className="text-ink/70">€0.00</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 flex items-baseline justify-between border-t-2 border-dashed border-ink/20 pt-5 font-display font-semibold">
                <span className="text-2xl">Total</span>
                <span className="text-5xl">€0.00</span>
              </p>
            </div>

            <div id="questions" className="scroll-mt-24">
              <h2 className={HEADING}>Good to know</h2>
              <div className="mt-6 divide-y-2 divide-ink/10">
                {QUESTIONS.map(({ question, answer }, i) => (
                  <details key={question} open={i === 0} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-medium [&::-webkit-details-marker]:hidden">
                      {question}
                      <PlusIcon
                        aria-hidden
                        className="size-5 shrink-0 transition-transform group-open:rotate-45"
                      />
                    </summary>
                    <p className="pb-6 pr-8 text-ink/75 text-pretty">
                      {answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
