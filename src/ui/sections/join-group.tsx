"use client";

import { setActiveGroupClient } from "@/services/groups/groups-service-client";
import { cancelJoinRequest, joinGroup } from "@/services/groups/join-actions";
import { Button, buttonVariants } from "@/ui/base/button";
import { AppBrand } from "@/ui/shared/app-brand";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

type Status = "invalid" | "member" | "invited" | "requested" | "new";

interface JoinGroupProps {
  code: string;
  group: { id: string; name: string } | null;
  status: Status;
}

const TEXT: Record<Exclude<Status, "requested">, string> = {
  invalid:
    "This link may have been used, reset or expired. Ask for a new one.",
  member: "You're already a member of this group.",
  invited: "You've been invited to share expenses in this group.",
  new: "Ask to join, and a group admin will approve your request.",
};

export function JoinGroup({ code, group, status }: JoinGroupProps) {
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
    router.push("/");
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

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] bg-card border border-border rounded-2xl p-8 flex flex-col items-center text-center gap-6">
        <AppBrand />
        <div role="status">
          <h1 className="text-2xl font-semibold mb-2 break-words">
            {status === "invalid"
              ? "Invite not found"
              : status === "requested"
                ? "Waiting for approval"
                : group?.name}
          </h1>
          <p className="text-sm text-muted-foreground text-pretty">
            {status === "requested"
              ? `We'll email you when an admin lets you into ${group?.name}.`
              : TEXT[status]}
          </p>
        </div>

        <div className="w-full space-y-3">
          {group && status === "member" && (
            <Button
              className="w-full h-11"
              disabled={isPending}
              onClick={() => run(() => open(group.id))}
            >
              Open Group
            </Button>
          )}
          {(status === "invited" || status === "new") && (
            <Button
              className="w-full h-11"
              disabled={isPending}
              onClick={join}
            >
              {status === "invited" ? "Join Group" : "Ask to Join"}
            </Button>
          )}
          {group && status === "requested" && (
            <Button
              variant="outline"
              className="w-full h-11"
              disabled={isPending}
              onClick={() => cancel(group.id)}
            >
              Cancel Request
            </Button>
          )}
          {status !== "member" && (
            <Link
              href="/"
              className={buttonVariants({
                variant: status === "invalid" ? "default" : "ghost",
                className: "w-full h-11",
              })}
            >
              Go to Home
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
