"use client";

import type { UserBalance } from "@/lib/settlement-engine";
import {
  removeMember,
  setMemberAdmin,
  transferOwnership,
  type ManageGroupData,
} from "@/services/groups/manage-actions";
import { Button } from "@/ui/base/button";
import { UserAvatar } from "@/ui/shared/avatar";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import {
  canRemoveMember,
  isGroupAdmin,
  isGroupOwner,
} from "@/utils/group/permissions";
import { formatMoney } from "@/utils/money";
import { Input } from "@/ui/base/input";
import { inviteMembers } from "@/services/groups/invite-actions";
import { useState } from "react";
import { toast } from "sonner";
import { REGEX_PATTERNS } from "@/validation/validation-helpers";
import { SettingsRow } from "@/ui/shared/settings-row";

type MemberListProps = Pick<ManageGroupData, "group" | "me" | "members">;

const getRoleLabel = (role: string) =>
  isGroupOwner(role) ? "Owner" : isGroupAdmin(role) ? "Admin" : "Member";

/** What to know about money before someone goes. Empty when they're settled. */
export function describeOpenBalance(
  { youOwe, youAreOwed }: UserBalance,
  currency: string,
  subject: "You" | "They",
) {
  const isYou = subject === "You";
  const lines = [
    youOwe > 0 && `${subject} still owe ${formatMoney(youOwe, currency)}.`,
    youAreOwed > 0 &&
      `${isYou ? "You're" : "They're"} still owed ${formatMoney(youAreOwed, currency)}.`,
  ].filter(Boolean);
  return lines.length > 0
    ? `${lines.join(" ")} Settle up first if you can. `
    : "";
}

export function MemberList({ group, me, members }: MemberListProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const isOwner = isGroupOwner(me.role);

  return (
    <SettingsRow
      title={`${members.length} ${members.length === 1 ? "member" : "members"}`}
    >
      <ul className="divide-y divide-border">
        {members.map((member) => {
          const isMe = member.id === me.id;
          const canRemove = canRemoveMember(me, member);
          const canManage = canRemove || (isOwner && !isMe);
          const isAdmin = isGroupAdmin(member.role);
          const isOpen = openId === member.id;

          return (
            <li key={member.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3">
                <UserAvatar name={member.name} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {member.name}
                    {isMe && " (you)"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {member.isGuest
                      ? "No account yet"
                      : getRoleLabel(member.role)}
                    {member.email && ` · ${member.email}`}
                  </p>
                </div>
                {canManage && (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-expanded={isOpen}
                    aria-label={`Manage ${member.name}`}
                    onClick={() => setOpenId(isOpen ? null : member.id)}
                  >
                    {isOpen ? "Done" : "Manage"}
                  </Button>
                )}
              </div>

              {canManage && isOpen && (
                <div className="flex flex-wrap gap-2 mt-3 pl-13">
                  {member.isGuest && isGroupAdmin(me.role) && (
                    <InviteGuest groupId={group.id} guest={member} />
                  )}
                  {isOwner && !member.isGuest && (
                    <>
                      <ConfirmDialog
                        trigger={
                          <Button variant="secondary" size="sm">
                            {isAdmin ? "Remove as admin" : "Make admin"}
                          </Button>
                        }
                        title={
                          isAdmin
                            ? `Remove ${member.name} as admin?`
                            : `Make ${member.name} an admin?`
                        }
                        description={
                          isAdmin
                            ? "They stay in the group as a member. Email invites they sent will need approval again."
                            : "Admins approve new people, remove members, close months and change the group's details."
                        }
                        confirmLabel={isAdmin ? "Remove as admin" : "Make admin"}
                        onConfirm={async () => {
                          const { error } = await setMemberAdmin(
                            group.id,
                            member.id,
                            !isAdmin,
                          );
                          return error;
                        }}
                      />
                      <ConfirmDialog
                        trigger={
                          <Button variant="secondary" size="sm">
                            Make owner
                          </Button>
                        }
                        title={`Make ${member.name} the owner?`}
                        description="You'll become an admin. Only they can choose admins, delete the group or hand it back to you."
                        confirmLabel="Make owner"
                        onConfirm={async () => {
                          const { error } = await transferOwnership(
                            group.id,
                            member.id,
                          );
                          return error;
                        }}
                      />
                    </>
                  )}
                  {canRemove && (
                    <ConfirmDialog
                      trigger={
                        <Button
                          variant="secondary"
                          size="sm"
                          className="text-destructive"
                        >
                          Remove from group
                        </Button>
                      }
                      title={`Remove ${member.name}?`}
                      description={`${describeOpenBalance(member.balance, group.currency, "They")}${member.isGuest ? "" : "They lose access right away. "}Their past expenses stay, so nobody's balance changes.`}
                      confirmLabel="Remove"
                      destructive
                      onConfirm={async () => {
                        const { error } = await removeMember(
                          group.id,
                          member.id,
                        );
                        if (error === null) toast.success(`${member.name} removed`);
                        return error;
                      }}
                    />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </SettingsRow>
  );
}

function InviteGuest({
  groupId,
  guest,
}: {
  groupId: string;
  guest: { id: string; name: string };
}) {
  const [email, setEmail] = useState("");

  return (
    <ConfirmDialog
      trigger={
        <Button variant="secondary" size="sm">
          Invite by email
        </Button>
      }
      title={`Invite ${guest.name}`}
      description="Whoever opens the link takes over this place, with its expenses and payments. Check the address."
      confirmLabel="Send invite"
      onConfirm={async () => {
        if (!REGEX_PATTERNS.Email.test(email.trim())) {
          return "Please enter a valid email";
        }
        const { error, sent } = await inviteMembers(
          groupId,
          [email],
          guest.id,
        );
        if (error) return error;
        if (sent === 0) {
          return "They're already a member or were invited in the last day. Cancel that invite first.";
        }
        toast.success("Invite sent", { description: email.trim() });
        setEmail("");
        return null;
      }}
    >
      <Input
        type="email"
        aria-label="Email address"
        placeholder="name@example.com"
        autoComplete="off"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </ConfirmDialog>
  );
}
