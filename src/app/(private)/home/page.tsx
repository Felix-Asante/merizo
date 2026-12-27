import { getActiveOrganizationId, getCurrentUser } from "@/lib/auth/server";
import { getDashboardData } from "@/services/dashboard/dashboard-actions";
import { getUserGroups } from "@/services/groups/groups-service-server";
import { getMyPendingRequests } from "@/services/groups/join-actions";
import { DashboardHome } from "@/ui/sections/dashboard/home";
import { NoGroupView } from "@/ui/sections/dashboard/home/no-group-view";

export default async function Home() {
  const [{ data: groups }, activeGroupId, pendingRequests, user] =
    await Promise.all([
      getUserGroups(),
      getActiveOrganizationId(),
      getMyPendingRequests(),
      getCurrentUser(),
    ]);

  const group = groups.find((g: { id: string }) => g.id === activeGroupId) ?? groups[0];
  if (!group) {
    return (
      <NoGroupView
        userName={user?.name ?? ""}
        pendingRequests={pendingRequests}
      />
    );
  }

  const { data } = await getDashboardData(group.id);
  if (!data) throw new Error("Failed to load home data");

  return (
    <DashboardHome
      group={group}
      data={data}
      pendingRequests={pendingRequests}
    />
  );
}
