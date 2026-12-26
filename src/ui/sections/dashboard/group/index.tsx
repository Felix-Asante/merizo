"use client";

import type { ManageGroupData } from "@/services/groups/manage-actions";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { isGroupAdmin } from "@/utils/group/permissions";
import { GroupDetailsForm } from "./group-details-form";
import { GroupExit } from "./group-exit";
import { InviteSection } from "./invite-section";
import {
  getJoinRequestsTitle,
  JOIN_REQUESTS_TEXT,
  JoinRequestList,
} from "@/ui/shared/join-request-list";
import { SettingsRow } from "@/ui/shared/settings-row";
import { MemberList } from "./member-list";

export function ManageGroup({ data }: { data: ManageGroupData }) {
  const { group, me, members, requests, invites, canChangeCurrency } = data;
  const isAdmin = isGroupAdmin(me.role);

  return (
    <div className="max-w-3xl mx-auto">
      <PageNavbar title="Group" />
      {requests.length > 0 && (
        <SettingsRow
          title={getJoinRequestsTitle(requests.length)}
          text={JOIN_REQUESTS_TEXT}
        >
          <JoinRequestList groupId={group.id} requests={requests} />
        </SettingsRow>
      )}
      <MemberList group={group} me={me} members={members} />
      <InviteSection group={group} isAdmin={isAdmin} invites={invites} />
      {isAdmin && (
        <GroupDetailsForm group={group} canChangeCurrency={canChangeCurrency} />
      )}
      <GroupExit group={group} me={me} members={members} />
    </div>
  );
}
