"use client";
"use memo";

import { Logger } from "@/lib/logger";
import { getDashboardData } from "@/services/dashboard/dashboard-actions";
import {
  getActiveGroup,
  setActiveGroupClient,
} from "@/services/groups/groups-service-client";
import { setActiveGroup } from "@/services/groups/groups-service-server";
import type { DashboardData } from "@/types";
import type { UserGroup } from "@/types/groups";
import { Button } from "@/ui/base/button";
import { ActivityItem } from "@/ui/shared/activity-item";
import { BalanceHeading } from "@/ui/shared/balance-heading";
import { SettledCard } from "@/ui/shared/settled-card";
import { InviteMembersModal } from "@/ui/shared/invite-members-modal";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircleIcon, UserPlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { DebtList } from "./debt-list";
import { GettingStarted } from "./getting-started";
import { DashboardShimmer } from "./dashboard-shimmer";
import { GroupSwitcher } from "./group-switcher";
import { JoinGroupModal } from "./join-group-modal";
import { NoGroupView } from "./no-group-view";
import { PendingRequests, type PendingRequest } from "./pending-requests";
import { QuickActions } from "./quick-actions";

interface DashboardHomeProps {
  groups: UserGroup[];
  initialData: DashboardData | null;
  pendingRequests: PendingRequest[];
}

const logger = new Logger("DashboardHome");

export function DashboardHome({
  groups,
  initialData,
  pendingRequests,
}: DashboardHomeProps) {
  const router = useRouter();

  const { data: activeGroup } = getActiveGroup();
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [isTransitioning, startTransition] = useTransition();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    initialData,
  );
  const [error, setError] = useState<string | null>(null);

  const [prevInitialData, setPrevInitialData] = useState(initialData);
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData);
    setDashboardData(initialData);
    setError(null);
  }

  const fetchDashboardData = async (groupId: string) => {
    setError(null);
    const result = await getDashboardData(groupId);
    if (result.error || !result.data) {
      setError(result.error ?? "Failed to load data");
      setDashboardData(null);
    } else {
      setDashboardData(result.data);
    }
  };

  const handleGroupChange = async (groupId: string) => {
    try {
      if (groupId === activeGroup?.id) return;

      startTransition(async () => {
        try {
          setDashboardData(null);
          setError(null);
          await Promise.all([
            setActiveGroupClient(groupId),
            setActiveGroup(groupId),
            fetchDashboardData(groupId),
          ]);
        } catch (err) {
          toast.error("Failed to set active group. Please try again.");
          logger.error("Failed to set active group", err as Error, { groupId });
        }
      });
    } catch (err) {
      toast.error("Failed to set active group. Please try again.");
      logger.error("Failed to set active group", err as Error, { groupId });
    }
  };

  if (groups.length === 0) {
    return (
      <>
        <div className="max-w-md mx-auto space-y-3">
          <PendingRequests requests={pendingRequests} />
        </div>
        <NoGroupView
          onCreateGroup={() => router.push("/groups/create")}
          onJoinGroup={() => setJoinModalOpen(true)}
        />
        <JoinGroupModal
          open={joinModalOpen}
          onClose={() => setJoinModalOpen(false)}
        />
      </>
    );
  }

  const userName = dashboardData?.userName ?? "there";

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-y-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">
            Welcome back, {userName.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground">
            Here&apos;s your expense summary
          </p>
        </div>
        <GroupSwitcher
          groups={groups}
          activeGroupId={activeGroup?.id ?? null}
          onGroupChange={handleGroupChange}
          onManageGroup={() => router.push("/group")}
          onCreateGroup={() => router.push("/groups/create")}
          onJoinGroup={() => setJoinModalOpen(true)}
        />
      </div>

      <PendingRequests requests={pendingRequests} />

      {!!dashboardData?.requestCount && (
        <Link
          href="/group"
          className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/10 p-4 hover:bg-primary/15 transition-colors"
        >
          <UserPlusIcon className="size-5 text-primary shrink-0" />
          <span className="flex-1 text-sm font-medium">
            {dashboardData.requestCount === 1
              ? "1 person wants to join"
              : `${dashboardData.requestCount} people want to join`}
          </span>
          <span className="text-sm font-medium text-primary">Review</span>
        </Link>
      )}

      <AnimatePresence mode="wait">
        {isTransitioning ? (
          <DashboardShimmer key="shimmer" />
        ) : error ? (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-card border border-destructive/20 p-8 flex flex-col items-center text-center"
          >
            <div className="flex items-center justify-center size-12 rounded-full bg-destructive/10 mb-3">
              <AlertCircleIcon className="size-5 text-destructive" />
            </div>
            <p className="text-sm font-medium mb-1">Something went wrong</p>
            <p className="text-xs text-muted-foreground mb-4">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => {
                if (activeGroup?.id) {
                  startTransition(async () => {
                    await fetchDashboardData(activeGroup.id);
                  });
                }
              }}
            >
              Try Again
            </Button>
          </motion.div>
        ) : dashboardData ? (
          <motion.div
            key={activeGroup?.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {dashboardData.activities.length === 0 ? (
              <GettingStarted
                groupName={
                  groups.find((g) => g.id === dashboardData.groupId)?.name ??
                  "Your group"
                }
                people={dashboardData.people}
                onInvite={() => setInviteModalOpen(true)}
              />
            ) : dashboardData.debts.length === 0 ? (
              <SettledCard
                title="You're all settled up"
                text="You don't owe anyone, and nobody owes you."
                people={dashboardData.people}
              />
            ) : (
              <section className="rounded-2xl bg-card border border-border/50 p-5">
                <BalanceHeading balance={dashboardData.balance} />
              </section>
            )}
            <DebtList data={dashboardData} />
            {/* The guide already covers these for a new group */}
            {dashboardData.activities.length > 0 && (
              <QuickActions
                activeGroupId={activeGroup?.id ?? null}
                onInvite={() => setInviteModalOpen(true)}
              />
            )}
            {dashboardData.activities.length > 0 && (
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
                <div className="rounded-2xl bg-card border border-border/50 overflow-hidden divide-y divide-border">
                  {dashboardData.activities.map((item) => (
                    <ActivityItem
                      key={item.id}
                      item={item}
                      currentMemberId={dashboardData.currentMemberId}
                    />
                  ))}
                </div>
              </section>
            )}
          </motion.div>
        ) : (
          <DashboardShimmer key="loading" />
        )}
      </AnimatePresence>

      <JoinGroupModal
        open={joinModalOpen}
        onClose={() => setJoinModalOpen(false)}
      />

      {activeGroup && (
        <InviteMembersModal
          open={inviteModalOpen}
          onClose={() => setInviteModalOpen(false)}
          groupId={activeGroup.id}
          groupName={activeGroup?.name ?? ""}
          inviteCode={activeGroup?.inviteCode ?? ""}
        />
      )}
    </div>
  );
}
