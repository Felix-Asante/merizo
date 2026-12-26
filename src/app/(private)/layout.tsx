import { getActiveOrganizationId, isAuthenticated } from "@/lib/auth/server";
import { getUserGroups } from "@/services/groups/groups-service-server";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { PeopleColorsProvider } from "@/ui/shared/people-colors";
import { DashboardLayout } from "@/ui/shared/layouts/dashboard-layout";
import { redirect } from "next/navigation";

export default async function PrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAuthenticated())) redirect("/login");

  const [{ data: groups }, activeGroupId] = await Promise.all([
    getUserGroups(),
    getActiveOrganizationId(),
  ]);

  const active = groups.find((g) => g.id === activeGroupId) ?? groups[0];
  // Oldest first, so people keep their color when someone new joins
  const members = active ? await groupRepo.getGroupMembers(active.id) : [];

  return (
    <PeopleColorsProvider names={members.map((m) => m.name)}>
      <DashboardLayout groups={groups} activeGroupId={active?.id ?? null}>
        {children}
      </DashboardLayout>
    </PeopleColorsProvider>
  );
}
