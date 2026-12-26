"use client";

import { EmailListInput } from "@/ui/shared/inputs/email-list-input";
import type { CreateGroupFormValues } from "@/validation/group-validation";
import { useFormContext } from "react-hook-form";

export function InviteMembersSection() {
  const { watch, setValue } = useFormContext<CreateGroupFormValues>();

  return (
    <section className="rounded-2xl bg-card border border-border/50 p-4 space-y-4">
      <div>
        <h2 className="text-sm font-semibold">Invite by email</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Optional. They can join without your approval. You can also share a link once the group is created.
        </p>
      </div>
      <EmailListInput
        emails={watch("memberEmails")}
        onChange={(emails) => setValue("memberEmails", emails)}
      />
    </section>
  );
}
