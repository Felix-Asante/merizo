import { AppConfig } from "@/config/app-config";
import { buttonVariants } from "@/ui/base/button";
import { cn } from "@/ui/utils";
import Link from "next/link";
import type { ComponentProps } from "react";
import { Chatter } from "./chatter";
import { Coin } from "./coin";
import { CONTAINER, HEADING } from "./styles";

/** The answers to what they asked at the top of the page. */
const ANSWERS: ComponentProps<typeof Chatter>["lines"] = [
  { id: "maya", text: "It was Ines!" },
  { id: "leo", text: "Paid you back!" },
  { id: "sam", text: "Told you I paid" },
  { id: "ines", text: "Bye, spreadsheet" },
];

const LINKS = [
  {
    title: "Merizo",
    items: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Features", href: "/#features" },
      { label: "What it costs", href: "/#cost" },
      { label: "Questions", href: "/#questions" },
    ],
  },
  {
    title: "Your account",
    items: [
      { label: "Sign up", href: "/signup" },
      { label: "Log in", href: "/login" },
      { label: "Forgot password", href: "/forgot-password" },
    ],
  },
  {
    title: "The small print",
    items: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

export function LandingFooter() {
  return (
    <>
      <section className="bg-night text-foreground overflow-hidden pt-20 sm:pt-28">
        <div className={cn(CONTAINER, "flex flex-col items-center text-center")}>
          <h2 className={cn(HEADING, "sm:text-6xl")}>
            Get even, the friendly way
          </h2>
          <p className="mt-4 text-lg text-foreground/80 text-pretty">
            Add your first bill in a minute. It&apos;s free.
          </p>
          <Link
            href="/signup"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-8 w-full sm:w-auto h-14 sm:px-8 text-lg",
            )}
          >
            Create a free account
          </Link>
        </div>
        <div className={cn(CONTAINER, "mt-16")}>
          <Chatter lines={ANSWERS} />
        </div>
      </section>

      <SiteFooter />
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-paper overflow-hidden">
      <div
        className={cn(
          CONTAINER,
          "grid grid-cols-2 md:grid-cols-[1fr_auto_auto_auto] gap-x-8 md:gap-x-12 lg:gap-x-20 gap-y-10 pt-14 sm:pt-20",
        )}
      >
        <p className="col-span-2 md:col-span-1 max-w-xs font-display text-2xl font-medium text-balance">
          Split bills with anyone, for anything.
        </p>
        {LINKS.map(({ title, items }) => (
          <nav key={title} aria-label={title}>
            <p className="text-sm text-ink/70">{title}</p>
            <ul className="mt-2">
              {items.map(({ label, href }) => {
                // Link ignores a second click on the same section
                const Tag = href.startsWith("/#") ? "a" : Link;
                return (
                  <li key={href}>
                    <Tag
                      href={href}
                      className="inline-block py-1.5 font-medium underline-offset-4 decoration-2 hover:underline"
                    >
                      {label}
                    </Tag>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>

      <div className={cn(CONTAINER, "@container pt-12 sm:pt-16")}>
        {/* The last letter is the coin from the logo. Its box is taller than
            the letters, so it must not catch clicks meant for the links */}
        <p
          aria-hidden
          className="pointer-events-none flex items-baseline justify-between font-display text-[36.7cqw] font-semibold leading-[0.8] tracking-tighter text-night select-none"
        >
          {/* Lines up the M with the text above */}
          <span className="-ml-[0.061em]">Meriz</span>
          <Coin className="size-[0.56em] shrink-0 overflow-visible" />
        </p>
      </div>
      <p className={cn(CONTAINER, "pt-8 pb-8 text-sm text-ink/70")}>
        © {new Date().getFullYear()} {AppConfig.name}
      </p>
    </footer>
  );
}
