import { getCurrentUser } from "@/lib/auth/server";
import { CreateGroup } from "@/ui/sections/dashboard/create-group";

export default async function CreateGroupPage() {
  const user = await getCurrentUser();
  return <CreateGroup userName={user?.name ?? ""} />;
}
