"use client";

import { setActiveGroupClient } from "@/services/groups/groups-service-client";
import {
  updateGroupDetails,
  type ManageGroupData,
} from "@/services/groups/manage-actions";
import { Button } from "@/ui/base/button";
import { Form } from "@/ui/base/form";
import {
  createGroupSchema,
  type GroupDetailsValues,
} from "@/validation/group-validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  CurrencySelector,
  GroupNameInput,
  GroupTypeSelector,
} from "../create-group/group-details-section";
import { SettingsRow } from "@/ui/shared/settings-row";

interface GroupDetailsFormProps {
  group: ManageGroupData["group"];
  canChangeCurrency: boolean;
}

export function GroupDetailsForm({
  group,
  canChangeCurrency,
}: GroupDetailsFormProps) {
  const form = useForm<GroupDetailsValues>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      name: group.name,
      type: group.type ?? undefined,
      currency: group.currency,
    },
  });

  const handleSubmit = async (values: GroupDetailsValues) => {
    try {
      const { error } = await updateGroupDetails(group.id, values);
      if (error !== null) {
        toast.error(error);
        return;
      }
      form.reset(values);
      // Refreshes the name and currency kept in the browser
      await setActiveGroupClient(group.id);
      toast.success("Changes saved");
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  const { isDirty, isSubmitting } = form.formState;

  return (
    <SettingsRow title="Details">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <GroupNameInput />
          <GroupTypeSelector />
          {canChangeCurrency ? (
            <CurrencySelector />
          ) : (
            <p className="text-sm text-muted-foreground">
              Currency: {group.currency}. Only the owner can change it, and only
              before the first expense or payment.
            </p>
          )}
          <Button type="submit" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? "Saving..." : "Save changes"}
          </Button>
        </form>
      </Form>
    </SettingsRow>
  );
}
