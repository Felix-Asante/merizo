"use client";

import {
  deleteGroup,
  removeMember,
  type ManageGroupData,
} from "@/services/groups/manage-actions";
import { Button } from "@/ui/base/button";
import { Input } from "@/ui/base/input";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import { isGroupOwner } from "@/utils/group/permissions";
import { useState } from "react";
import { describeOpenBalance } from "./member-list";
import { SettingsRow } from "@/ui/shared/settings-row";

// A full load, because the browser still holds the group that's gone
const goHome = () => window.location.assign("/home");

export function GroupExit({
  group,
  me,
  members,
}: Pick<ManageGroupData, "group" | "me" | "members">) {
  const [name, setName] = useState("");
  const balance = members.find((m) => m.id === me.id)?.balance;

  if (!isGroupOwner(me.role)) {
    return (
      <SettingsRow
        title="Leave group"
        text="You lose access, but your past expenses stay in the group."
      >
        <ConfirmDialog
          trigger={
            <Button variant="outline" className="text-destructive">
              Leave group
            </Button>
          }
          title={`Leave ${group.name}?`}
          description={`${balance ? describeOpenBalance(balance, group.currency, "You") : ""}To come back, you'll need a new invite or an admin's approval.`}
          confirmLabel="Leave"
          destructive
          onConfirm={async () => {
            const { error } = await removeMember(group.id, me.id);
            if (error === null) goHome();
            return error;
          }}
        />
      </SettingsRow>
    );
  }

  return (
    <SettingsRow
      title="Delete group"
      text={
        members.some((m) => m.id !== me.id && !m.isGuest)
          ? "Everyone loses access to the group and all its expenses and payments. If you only want to leave, make someone else the owner first."
          : "You lose access to the group and all its expenses and payments."
      }
    >
      <ConfirmDialog
        trigger={<Button variant="destructive">Delete group</Button>}
        title={`Delete ${group.name}?`}
        description={`You can't bring it back from the app. Type "${group.name}" to confirm.`}
        confirmLabel="Delete group"
        destructive
        onConfirm={async () => {
          const { error } = await deleteGroup(group.id, name);
          if (error === null) goHome();
          return error;
        }}
      >
        <Input
          aria-label="Group name"
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </ConfirmDialog>
    </SettingsRow>
  );
}
