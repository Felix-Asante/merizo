import { getCurrentUser } from "@/lib/auth/server";
import { groupRepo } from "@/lib/db/pg/drizzle/group-repo";
import { setActiveGroup } from "@/services/groups/groups-service-server";
import { redirect } from "next/navigation";

/** Where links in emails go: Settle up, in the group the email is about. */
export async function GET(_request: Request, ctx: RouteContext<"/open/[id]">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?group=${encodeURIComponent(id)}`);

  if (!(await groupRepo.getActiveMember(id, user.id))) redirect("/home");
  await setActiveGroup(id);
  redirect("/settle");
}
