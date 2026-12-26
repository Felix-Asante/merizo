"use client";

import type { ManageGroupData } from "@/services/groups/manage-actions";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { isGroupAdmin } from "@/utils/group/permissions";
import { GroupDetailsForm } from "./group-details-form";
import { GroupExit } from "./group-exit";
import { InviteSection } from "./invite-section";
import { JoinRequests } from "./join-requests";
import { MemberList } from "./member-list";

export function ManageGroup({ data }: { data: ManageGroupData }) {
  const { group, me, members, requests, invites, canChangeCurrency } = data;
  const isAdmin = isGroupAdmin(me.role);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <PageNavbar title={group.name} />
      <JoinRequests groupId={group.id} requests={requests} />
      <MemberList group={group} me={me} members={members} />
      <InviteSection group={group} isAdmin={isAdmin} invites={invites} />
      {isAdmin && (
        <GroupDetailsForm group={group} canChangeCurrency={canChangeCurrency} />
      )}
      <GroupExit group={group} me={me} members={members} />
    </div>
  );
}
