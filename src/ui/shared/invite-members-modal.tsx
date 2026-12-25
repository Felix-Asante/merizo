"use client";

import { useState, useTransition } from "react";
import { Dialog } from "radix-ui";
import { XIcon, ShareIcon } from "lucide-react";
import { Button } from "@/ui/base/button";
import { inviteMembers } from "@/services/groups/invite-actions";
import { EmailListInput } from "@/ui/shared/inputs/email-list-input";
import { BottomSheet } from "@/ui/shared/bottom-sheet";
import { GroupCodeDisplay } from "@/ui/shared/group-code-display";
import { useMediaQuery } from "@/ui/hooks/use-media-query";
import { getJoinPath } from "@/utils/group/join-path";
import { toast } from "sonner";

interface InviteMembersModalProps {
  open: boolean;
  onClose: () => void;
  groupId: string;
  groupName: string;
  inviteCode: string;
}

export function InviteMembersModal({
  open,
  onClose,
  groupId,
  groupName,
  inviteCode,
}: InviteMembersModalProps) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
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

  const handleShareLink = async () => {
    const link = `${window.location.origin}${getJoinPath(inviteCode)}`;
    await navigator.clipboard.writeText(link);
    toast.success("Invite link copied!");
  };

  const content = (
    <div className="px-4 pb-6 space-y-4">
      <p className="text-sm text-muted-foreground">
        Invite people to{" "}
        <span className="font-medium text-foreground">{groupName}</span>
      </p>

      <EmailListInput emails={emails} onChange={setEmails} />

      <div className="pt-2 space-y-3">
        <div>
          <p className="text-xs text-muted-foreground mb-2">Group Code</p>
          <GroupCodeDisplay code={inviteCode} />
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleShareLink}
          className="w-full h-10 rounded-xl"
        >
          <ShareIcon className="size-4" />
          Copy Invite Link
        </Button>

        {emails.length > 0 && (
          <Button
            type="button"
            onClick={handleSendInvites}
            disabled={isSending}
            className="w-full h-10 rounded-xl"
          >
            {isSending
              ? "Sending..."
              : `Send ${emails.length} ${emails.length === 1 ? "Invite" : "Invites"}`}
          </Button>
        )}
      </div>
    </div>
  );

  if (isDesktop) {
    return (
      <Dialog.Root
        open={open}
        onOpenChange={(v) => {
          if (!v) handleClose();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-full max-w-md rounded-2xl bg-card border border-border/50 shadow-xl overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
            <div className="flex items-center justify-between p-4 pb-2">
              <Dialog.Title className="text-base font-semibold">
                Invite Members
              </Dialog.Title>
              <Dialog.Close className="p-1.5 rounded-lg hover:bg-accent transition-colors">
                <XIcon className="size-4 text-muted-foreground" />
              </Dialog.Close>
            </div>
            {content}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  return (
    <BottomSheet open={open} onClose={handleClose} title="Invite Members">
      {content}
    </BottomSheet>
  );
}
