"use client";

import { answerJoinRequest } from "@/services/groups/join-actions";
import type { ManageGroupData } from "@/services/groups/manage-actions";
import { Button } from "@/ui/base/button";
import { UserIcon, UserPlusIcon } from "lucide-react";
import { UserAvatar } from "./avatar";
import { ChoiceChip } from "./choice-chip";
import { ConfirmDialog } from "./confirm-dialog";
import { formatDate } from "@/utils/activity-log";
import { useState, useTransition } from "react";
import { toast } from "sonner";

export const getJoinRequestsTitle = (count: number) =>
  count === 1 ? "1 person wants to join" : `${count} people want to join`;

export const JOIN_REQUESTS_TEXT =
  "They can't see anything in the group until you approve.";

interface JoinRequestListProps {
  groupId: string;
  requests: ManageGroupData["requests"];
  guests: { id: string; name: string }[];
}

/** People asking to join, for admins to approve or decline. */
export function JoinRequestList({
  groupId,
  requests,
  guests,
}: JoinRequestListProps) {
  const [isPending, startTransition] = useTransition();

  const answer = (userId: string, name: string, approve: boolean) => {
    startTransition(async () => {
      try {
        const { error } = await answerJoinRequest(groupId, userId, approve);
        if (error !== null) toast.error(error);
        else toast.success(approve ? `${name} is in` : "Request declined");
      } catch {
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return (
    <ul className="divide-y divide-border">
      {requests.map(({ userId, name, email, requestedAt }) => (
        <li
          key={userId}
          className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
        >
          <UserAvatar name={name} />
          <div className="flex-1 min-w-40">
            <p className="text-sm font-medium break-words">{name}</p>
            <p className="text-xs text-muted-foreground break-all">{email}</p>
            <p className="text-xs text-muted-foreground">
              Asked on {formatDate(requestedAt)}
            </p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
                className="flex-1 sm:flex-none"
              disabled={isPending}
              aria-label={`Decline ${name}`}
              onClick={() => answer(userId, name, false)}
            >
              Decline
            </Button>
            {guests.length > 0 ? (
              <ApproveAs
                name={name}
                guests={guests}
                disabled={isPending}
                onApprove={async (guestId) => {
                  const { error } = await answerJoinRequest(
                    groupId,
                    userId,
                    true,
                    guestId,
                  );
                  if (!error) toast.success(`${name} is in`);
                  return error;
                }}
              />
            ) : (
              <Button
                size="sm"
                className="flex-1 sm:flex-none"
                disabled={isPending}
                aria-label={`Approve ${name}`}
                onClick={() => answer(userId, name, true)}
              >
                Approve
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Asks if the person was already added by name, so they keep that history. */
function ApproveAs({
  name,
  guests,
  disabled,
  onApprove,
}: {
  name: string;
  guests: JoinRequestListProps["guests"];
  disabled: boolean;
  onApprove: (guestId?: string) => Promise<string | null>;
}) {
  const [guestId, setGuestId] = useState<string>();

  return (
    <ConfirmDialog
      trigger={
        <Button
          size="sm"
          className="flex-1 sm:flex-none"
          disabled={disabled}
          aria-label={`Approve ${name}`}
        >
          Approve
        </Button>
      }
      title={`Who is ${name}?`}
      description="If you already added them by name, pick that name. They take over its expenses and payments, and you can't undo it."
      confirmLabel="Approve"
      onConfirm={() => onApprove(guestId)}
    >
      <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto">
        <ChoiceChip
          icon={UserPlusIcon}
          label="Someone new"
          isSelected={!guestId}
          onClick={() => setGuestId(undefined)}
        />
        {guests.map((guest) => (
          <ChoiceChip
            key={guest.id}
            icon={UserIcon}
            label={guest.name}
            isSelected={guestId === guest.id}
            onClick={() => setGuestId(guest.id)}
          />
        ))}
      </div>
    </ConfirmDialog>
  );
}
