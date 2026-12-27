import { getActiveOrganizationId } from "@/lib/auth/server";
import { getManageGroupData } from "@/services/groups/manage-actions";
import { ManageGroup } from "@/ui/sections/dashboard/group";
import { redirect } from "next/navigation";

export default async function GroupPage() {
  const groupId = await getActiveOrganizationId();
  if (!groupId) redirect("/home");

  const data = await getManageGroupData(groupId);
  return <ManageGroup key={groupId} data={data} />;
}
