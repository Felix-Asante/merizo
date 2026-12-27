"use client";

import { setActiveGroupClient } from "@/services/groups/groups-service-client";
import { cancelJoinRequest, joinGroup } from "@/services/groups/join-actions";
import { Button, buttonVariants } from "@/ui/base/button";
import { AppBrand } from "@/ui/shared/app-brand";
import { BillPile } from "@/ui/shared/bill-pile";
import { cn } from "@/ui/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

type Status = "invalid" | "limited" | "member" | "invited" | "requested" | "new";

interface JoinGroupProps {
  code: string;
  group: { id: string; name: string } | null;
  status: Status;
  /** The account that would join. */
  email: string;
}

const TEXT: Record<Status, { heading: string; text: string }> = {
  invalid: {
    heading: "This invite doesn't work",
    text: "It may have been used, reset or expired. Ask for a new one.",
  },
  limited: {
    heading: "Too many attempts",
    text: "Wait 15 minutes, then open your invite again.",
  },
  member: {
    heading: "You're already in",
    text: "You're a member of this group.",
  },
  invited: {
    heading: "You're invited to",
    text: "Share expenses with this group and always know who owes what.",
  },
  requested: {
    heading: "Waiting for approval",
    text: "We'll email you when a group admin lets you in.",
  },
  new: {
    heading: "You're invited to",
    text: "Ask to join, and a group admin will let you in.",
  },
};

const PRIMARY = "w-full bg-ink text-paper hover:bg-ink/85";
const SECONDARY = "w-full text-ink hover:bg-ink/10 hover:text-ink";

export function JoinGroup({ code, group, status, email }: JoinGroupProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const run = (task: () => Promise<void>) => {
    startTransition(async () => {
      try {
        await task();
      } catch {
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  const open = async (groupId: string) => {
    await setActiveGroupClient(groupId);
    router.push("/home");
  };

  const join = () =>
    run(async () => {
      const { error, data } = await joinGroup(code);
      if (error !== null) toast.error(error);
      else if (data.status === "joined") await open(data.groupId);
      else router.refresh();
    });

  const cancel = (groupId: string) =>
    run(async () => {
      const { error } = await cancelJoinRequest(groupId);
      if (error !== null) toast.error(error);
      else router.refresh();
    });

  const { heading, text } = TEXT[status];

  return (
    <div className="flex flex-col min-h-dvh bg-night overflow-hidden">
      <header className="p-5 lg:px-12 lg:py-8">
        <AppBrand />
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-5 pb-6">
        <article className="receipt-edge w-full max-w-md bg-paper text-ink rounded-t-xl px-7 pt-10 pb-12 sm:px-10 text-center">
          <div role="status">
            {group ? (
              <h1>
                <span className="block font-sans text-base font-normal text-ink/75">
                  {heading}
                </span>
                <span className="block mt-2 text-4xl sm:text-5xl font-medium text-balance break-words">
                  {group.name}
                </span>
              </h1>
            ) : (
              <h1 className="text-3xl font-medium text-balance">{heading}</h1>
            )}
            <p className="mt-4 text-ink/75 text-pretty">{text}</p>
          </div>

          <div className="mt-8 pt-8 border-t-2 border-dashed border-ink/20 space-y-2">
            {group && status === "member" && (
              <Button
                size="lg"
                className={PRIMARY}
                disabled={isPending}
                onClick={() => run(() => open(group.id))}
              >
                Open group
              </Button>
            )}
            {(status === "invited" || status === "new") && (
              <Button
                size="lg"
                className={PRIMARY}
                disabled={isPending}
                onClick={join}
              >
                {status === "invited" ? "Join group" : "Ask to join"}
              </Button>
            )}
            {status !== "member" && (
              <Link
                href="/home"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "lg" }),
                  !group || status === "requested"
                    ? PRIMARY
                    : SECONDARY,
                )}
              >
                Go to home
              </Link>
            )}
            {group && status === "requested" && (
              <Button
                variant="ghost"
                size="lg"
                className={SECONDARY}
                disabled={isPending}
                onClick={() => cancel(group.id)}
              >
                Cancel request
              </Button>
            )}
          </div>

          <p className="mt-6 text-sm text-ink/70 break-words">
            Logged in as {email}
          </p>
        </article>
      </main>

      <BillPile
        className="h-44 sm:h-56 shrink-0"
      />
    </div>
  );
}
