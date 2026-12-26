"use client";

import { Button, buttonVariants } from "@/ui/base/button";
import { BillIllustration } from "@/ui/shared/bill-illustration";
import { CheckIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

interface GettingStartedProps {
  groupName: string;
  people: string[];
  isAdmin: boolean;
  onInvite: () => void;
}

/** Shown until the group has its first expense. */
export function GettingStarted({
  groupName,
  people,
  isAdmin,
  onInvite,
}: GettingStartedProps) {
  const hasInvited = people.length > 1;

  return (
    <section className="rounded-2xl bg-card overflow-hidden">
      <div className="flex flex-col-reverse sm:flex-row items-center sm:items-end sm:justify-between bg-night px-5 sm:px-8">
        <div className="self-stretch sm:self-center pb-6 sm:py-6 text-center sm:text-left">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance break-words text-foreground">
            {groupName} is ready
          </h2>
          <p className="mt-2 text-sm text-foreground/75 text-pretty">
            {hasInvited
              ? `${people.length} people are in. Add a cost and Merizo works out who owes what.`
              : "It's just you for now, so the whole bill is yours. Each person who joins takes a share."}
          </p>
        </div>
        <BillIllustration
          people={people}
          className="w-44 sm:w-60 shrink-0 mt-4 mb-4 sm:mb-0"
        />
      </div>

      <ol className="divide-y">
        <Step
          emoji="👋"
          title={hasInvited ? "Invite more people" : "Invite your people"}
          text={
            isAdmin
              ? "Send a link or an email, or just add their name to start now."
              : "Send a link or an email to whoever shares the costs."
          }
          isDone={hasInvited}
        >
          <Button variant={hasInvited ? "outline" : "default"} onClick={onInvite}>
            Invite
          </Button>
        </Step>
        <Step
          emoji="🧾"
          title="Add your first expense"
          text="Dinner, train tickets, rent. Anything you split."
        >
          <Link
            href="/expenses"
            className={buttonVariants({
              variant: hasInvited ? "default" : "outline",
            })}
          >
            Add
          </Link>
        </Step>
      </ol>
    </section>
  );
}

function Step({
  emoji,
  title,
  text,
  isDone,
  children,
}: {
  emoji: string;
  title: string;
  text: string;
  isDone?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-4 px-5 sm:px-8 py-4">
      <span aria-hidden className="relative text-3xl leading-none">
        {emoji}
        {isDone && (
          <span className="absolute -right-1.5 -bottom-1 flex items-center justify-center size-4 rounded-full bg-primary text-primary-foreground ring-2 ring-card">
            <CheckIcon className="size-3" strokeWidth={3} />
          </span>
        )}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-base font-semibold">
          {title}
          {isDone && <span className="sr-only"> (done)</span>}
        </p>
        <p className="text-sm text-muted-foreground text-pretty">{text}</p>
      </div>
      {children}
    </li>
  );
}
