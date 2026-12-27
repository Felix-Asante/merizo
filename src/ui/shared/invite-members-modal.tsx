"use client";

import { useState, useTransition } from "react";
import { ShareIcon } from "lucide-react";
import { Modal } from "@/ui/shared/modal";
import { Button } from "@/ui/base/button";
import { inviteMembers } from "@/services/groups/invite-actions";
import { AddGuestForm } from "./add-guest-form";
import { EmailListInput } from "@/ui/shared/inputs/email-list-input";
import { GroupCodeDisplay } from "@/ui/shared/group-code-display";
import { shareInvite } from "@/utils/group/share-invite";
import { toast } from "sonner";

interface InviteMembersModalProps {
  open: boolean;
  onClose: () => void;
  groupId: string;
  groupName: string;
  inviteCode: string;
  isAdmin: boolean;
}

export function InviteMembersModal({
  open,
  onClose,
  groupId,
  groupName,
  inviteCode,
  isAdmin,
}: InviteMembersModalProps) {
  const [emails, setEmails] = useState<string[]>([]);
  const [isSending, startSending] = useTransition();

  const handleClose = () => {
    setEmails([]);
    onClose();
  };

  const handleSendInvites = () => {
    startSending(async () => {
      try {
        const { error, sent } = await inviteMembers(groupId, emails);
        if (error) {
          toast.error(error);
          return;
        }
        if (sent === 0) {
          toast.info("They're already members or were invited in the last day.");
        } else {
          toast.success(`${sent} ${sent === 1 ? "invite" : "invites"} sent`);
        }
        handleClose();
      } catch {
        toast.error("We couldn't send the invites. Please try again.");
      }
    });
  };

  const content = (
    <div className="px-4 lg:px-5 pb-6 space-y-4">
      <p className="text-sm text-muted-foreground">
        Invite people to{" "}
        <span className="font-medium text-foreground">{groupName}</span>. Email
        invites from an admin work straight away. Everyone else needs an
        admin&apos;s approval.
      </p>

      <EmailListInput emails={emails} onChange={setEmails} />

      <div className="pt-2 space-y-3">
        <div>
          <p className="text-xs text-muted-foreground mb-2">Group code</p>
          <GroupCodeDisplay code={inviteCode} />
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => shareInvite(groupName, inviteCode)}
          className="w-full h-10 rounded-[10px]"
        >
          <ShareIcon className="size-4" />
          Share invite link
        </Button>

        {emails.length > 0 && (
          <Button
            type="button"
            onClick={handleSendInvites}
            disabled={isSending}
            className="w-full h-10 rounded-[10px]"
          >
            {isSending
              ? "Sending..."
              : `Send ${emails.length} ${emails.length === 1 ? "invite" : "invites"}`}
          </Button>
        )}
      </div>

      {isAdmin && (
        <div className="border-t pt-4 space-y-3">
          <div>
            <h3 className="text-sm font-medium">No account yet?</h3>
            <p className="text-sm text-muted-foreground">
              Add them by name and start splitting. They can take over when they
              join.
            </p>
          </div>
          <AddGuestForm groupId={groupId} />
        </div>
      )}
    </div>
  );

  return (
    <Modal open={open} onClose={handleClose} title={isAdmin ? "Add people" : "Invite people"}>
      {content}
    </Modal>
  );
}
