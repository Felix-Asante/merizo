"use client";

import type { DashboardData } from "@/types";
import { ActivityItem } from "@/ui/shared/activity-item";
import { InviteMembersModal } from "@/ui/shared/invite-members-modal";
import { SettledCard } from "@/ui/shared/settled-card";
import Link from "next/link";
import { useState } from "react";
import { BalanceCard } from "@/ui/shared/balance-card";
import {
  getJoinRequestsTitle,
  JOIN_REQUESTS_TEXT,
  JoinRequestList,
} from "@/ui/shared/join-request-list";
import { PaymentRequests } from "@/ui/shared/payment-requests";
import { DebtList } from "./debt-list";
import { GettingStarted } from "./getting-started";
import { QuickActions } from "./quick-actions";
import { PendingRequests, type PendingRequest } from "./pending-requests";

const MAX_JOIN_REQUESTS = 3;

interface DashboardHomeProps {
  group: { id: string; name: string; inviteCode: string };
  data: DashboardData;
  pendingRequests: PendingRequest[];
}

export function DashboardHome({
  group,
  data,
  pendingRequests,
}: DashboardHomeProps) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const {
    activities,
    currentMemberId,
    debts,
    people,
    joinRequests,
    userName,
  } = data;
  const openInvite = () => setInviteOpen(true);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold mb-1">
          Welcome back, {userName.split(" ")[0]}
        </h1>
        <p className="text-sm text-muted-foreground">
          Here&apos;s your expense summary
        </p>
      </div>

      <PendingRequests requests={pendingRequests} />

      <PaymentRequests
        groupId={group.id}
        payments={data.paymentsToConfirm}
        members={data.members}
      />

      {joinRequests.length > 0 && (
        <section className="rounded-2xl border border-primary/30 bg-card p-5">
          <h2 className="text-lg font-semibold">
            {getJoinRequestsTitle(joinRequests.length)}
          </h2>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">
            {JOIN_REQUESTS_TEXT}
          </p>
          <JoinRequestList
            groupId={group.id}
            requests={joinRequests.slice(0, MAX_JOIN_REQUESTS)}
          />
          {joinRequests.length > MAX_JOIN_REQUESTS && (
            <Link
              href="/group"
              className="inline-block mt-4 text-sm text-primary font-medium hover:underline"
            >
              See all {joinRequests.length}
            </Link>
          )}
        </section>
      )}

      {activities.length === 0 ? (
        <>
          <GettingStarted
            groupName={group.name}
            people={people}
            onInvite={openInvite}
          />
          <QuickActions />
        </>
      ) : (
        <>
          {debts.length === 0 ? (
            <SettledCard
              title="You're all settled up"
              text="You don't owe anyone, and nobody owes you."
              people={people}
            />
          ) : (
            <BalanceCard {...data} />
          )}
          <DebtList data={data} />
          <QuickActions onInvite={openInvite} />
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">Recent activity</h2>
              <Link
                href="/activity"
                className="text-sm text-primary font-medium hover:underline"
              >
                See all
              </Link>
            </div>
            <div className="rounded-2xl bg-card overflow-hidden divide-y">
              {activities.map((item) => (
                <ActivityItem
                  key={item.id}
                  item={item}
                  currentMemberId={currentMemberId}
                />
              ))}
            </div>
          </section>
        </>
      )}

      <InviteMembersModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        groupId={group.id}
        groupName={group.name}
        inviteCode={group.inviteCode}
      />
    </div>
  );
}
