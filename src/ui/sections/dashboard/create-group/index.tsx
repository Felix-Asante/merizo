"use client";
import { setActiveGroupClient } from "@/services/groups/groups-service-client";
import { inviteMembers } from "@/services/groups/invite-actions";
import { createGroup } from "@/services/groups/groups-service-server";
import { Form } from "@/ui/base/form";
import { generateRandomString, slugify } from "@/utils";
import { generateGroupCode } from "@/utils/group/code-generator";
import {
  createGroupFormSchema,
  type CreateGroupFormValues,
} from "@/validation/group-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { GroupDetailsSection } from "./group-details-section";
import { BillIllustration } from "@/ui/shared/bill-illustration";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { InviteMembersSection } from "./invite-members-section";
import { CreateGroupSubmitButton } from "./submit-button";
import { Logger } from "@/lib/logger";

const logger = new Logger("CreateGroupPage");

export function CreateGroup({ userName }: { userName: string }) {
  const router = useRouter();
  const [isSuccess, setIsSuccess] = useState(false);
  const form = useForm<CreateGroupFormValues>({
    resolver: zodResolver(createGroupFormSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      type: undefined,
      currency: "MAD",
      memberEmails: [],
    },
  });

  const createGroupMutation = useMutation({
    mutationFn: createGroup,
  });

  const handleSubmit = async (data: CreateGroupFormValues) => {
    const slug =
      `${slugify(data.name)}-${generateRandomString(4)}`.toLowerCase();
    const payload = {
      name: data.name,
      slug: slug,
      inviteCode: generateGroupCode(),
      currency: data.currency,
      type: data.type,
    };
    try {
      const result = await createGroupMutation.mutateAsync(payload);
      if (result.error || !result.success) {
        toast.error("Failed to create group. Please try again.");
        logger.error("Failed to create group", result.error as Error, {
          payload,
        });
        return;
      }
      setIsSuccess(true);
      toast.success("Group created");
      if (result.data) {
        await setActiveGroupClient(result.data.id);
        if (data.memberEmails.length > 0) {
          const invites = await inviteMembers(
            result.data.id,
            data.memberEmails,
          );
          if (invites.error) toast.error(invites.error);
        }
      }
      form.reset();
      setTimeout(() => {
        router.push("/");
      }, 1200);
    } catch (error) {
      toast.error("Failed to create group. Please try again.");
      logger.error("Failed to create group", error as Error, { payload });
    }
  };

  const name = form.watch("name").trim();

  return (
    <div className="max-w-3xl mx-auto">
      <PageNavbar title="Create a group" hasBack />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="grid grid-cols-1 gap-8 items-start lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-8"
        >
          <div className="space-y-8">
            <GroupDetailsSection />
            <InviteMembersSection />
            <CreateGroupSubmitButton isSuccess={isSuccess} />
          </div>
          <aside className="hidden lg:block rounded-2xl bg-night overflow-hidden pt-8 text-center">
            <p className="px-6 font-display text-2xl font-medium break-words">
              {name || "Your new group"}
            </p>
            <p className="mt-2 px-6 text-sm text-foreground/75">
              The bill splits as people join
            </p>
            <BillIllustration people={[userName]} className="w-full mt-6" />
          </aside>
        </form>
      </Form>
    </div>
  );
}
