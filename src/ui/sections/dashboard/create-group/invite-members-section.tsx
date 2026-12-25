"use client";

import { motion } from "framer-motion";
import { ShareIcon } from "lucide-react";
import { Button } from "@/ui/base/button";
import { GroupCodeDisplay } from "@/ui/shared/group-code-display";
import { getJoinPath } from "@/utils/group/join-path";
import { EmailListInput } from "@/ui/shared/inputs/email-list-input";
import type { CreateGroupFormValues } from "@/validation/group-validation";
import { useFormContext } from "react-hook-form";
import { toast } from "sonner";

interface InviteMembersSectionProps {
  groupCode: string;
}

export function InviteMembersSection({ groupCode }: InviteMembersSectionProps) {
  const { watch, setValue } = useFormContext<CreateGroupFormValues>();

  const handleShareLink = async () => {
    const link = `${location.origin}${getJoinPath(groupCode)}`;
    await navigator.clipboard.writeText(link);
    toast.success("Invite link copied!");
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: 0.1 }}
      className="rounded-2xl bg-card border border-border/50 p-4 space-y-4"
    >
      <h3 className="text-sm font-semibold text-muted-foreground">
        Invite Members
      </h3>

      <EmailListInput
        emails={watch("memberEmails")}
        onChange={(emails) => setValue("memberEmails", emails)}
      />

      <div className="pt-2 space-y-3">
        <div>
          <p className="text-xs text-muted-foreground mb-2">Group Code</p>
          <GroupCodeDisplay code={groupCode} />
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

        <p className="text-xs text-muted-foreground text-center">
          You can always invite more members later
        </p>
      </div>
    </motion.section>
  );
}
