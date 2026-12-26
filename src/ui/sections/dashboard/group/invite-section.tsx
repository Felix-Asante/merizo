"use client";

import { setActiveGroupClient } from "@/services/groups/groups-service-client";
import { cancelPersonalInvite } from "@/services/groups/join-actions";
import {
  resetInviteCode,
  type ManageGroupData,
} from "@/services/groups/manage-actions";
import { Button } from "@/ui/base/button";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import { InviteMembersModal } from "@/ui/shared/invite-members-modal";
import { formatDate } from "@/utils/activity-log";
import { useState } from "react";
import { toast } from "sonner";
import { SettingsRow } from "@/ui/shared/settings-row";

interface InviteSectionProps {
  group: ManageGroupData["group"];
  isAdmin: boolean;
  invites: ManageGroupData["invites"];
}

export function InviteSection({ group, isAdmin, invites }: InviteSectionProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <SettingsRow
      title="Invites"
      text={
        isAdmin
          ? "People you email get in with one tap. Anyone using the shared link or code needs an admin's approval."
          : "An admin approves everyone you invite."
      }
    >
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setIsOpen(true)}>
          {isAdmin ? "Add people" : "Invite people"}
        </Button>
        {isAdmin && (
          <ConfirmDialog
            trigger={<Button variant="outline">Reset invite link</Button>}
            title="Reset the invite link?"
            description="The current link and code stop working, and you get new ones. Personal invites you emailed keep working."
            confirmLabel="Reset link"
            onConfirm={async () => {
              const { error } = await resetInviteCode(group.id);
              if (error !== null) return error;
              await setActiveGroupClient(group.id);
              toast.success("New invite link ready");
              return null;
            }}
          />
        )}
      </div>

      {invites.length > 0 && (
        <div>
          <h3 className="text-sm font-medium mb-1">Waiting to be used</h3>
          <ul className="divide-y divide-border">
            {invites.map((invite) => (
              <li key={invite.id} className="flex items-center gap-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{invite.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {invite.guestName && `Joins as ${invite.guestName} · `}
                    Expires {formatDate(invite.expiresAt)}
                  </p>
                </div>
                <ConfirmDialog
                  trigger={
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Cancel invite for ${invite.email}`}
                    >
                      Cancel
                    </Button>
                  }
                  title="Cancel this invite?"
                  description={`The link sent to ${invite.email} will stop working.`}
                  confirmLabel="Cancel invite"
                  destructive
                  onConfirm={async () => {
                    const { error } = await cancelPersonalInvite(
                      group.id,
                      invite.id,
                    );
                    return error;
                  }}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      <InviteMembersModal
        open={isOpen}
        onClose={() => setIsOpen(false)}
        groupId={group.id}
        groupName={group.name}
        inviteCode={group.inviteCode}
        isAdmin={isAdmin}
      />
    </SettingsRow>
  );
}
