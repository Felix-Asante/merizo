"use client";

import { cancelJoinRequest } from "@/services/groups/join-actions";
import { Button } from "@/ui/base/button";
import { HourglassIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

export type PendingRequest = { groupId: string; groupName: string };

/** The current user's own requests that no admin has answered yet. */
export function PendingRequests({ requests }: { requests: PendingRequest[] }) {
  const [isPending, startTransition] = useTransition();

  const handleCancel = (groupId: string) => {
    startTransition(async () => {
      try {
        const { error } = await cancelJoinRequest(groupId);
        if (error !== null) toast.error(error);
      } catch {
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return requests.map(({ groupId, groupName }) => (
    <section
      key={groupId}
      className="flex items-center gap-3 rounded-2xl bg-card border border-border/50 p-4"
    >
      <HourglassIcon className="size-5 text-amber-400 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">
          Waiting to join {groupName}
        </p>
        <p className="text-xs text-muted-foreground">
          We&apos;ll email you when an admin approves it.
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={isPending}
        aria-label={`Cancel request to join ${groupName}`}
        onClick={() => handleCancel(groupId)}
      >
        Cancel
      </Button>
    </section>
  ));
}
