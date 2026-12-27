import { getCurrentUser } from "@/lib/auth/server";
import { notificationRepo } from "@/lib/db/pg/drizzle/notification-repo";
import { ProfilePage } from "@/ui/sections/dashboard/profile";
import { redirect } from "next/navigation";

export default async function ProfileRoute() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <ProfilePage
      name={user.name}
      email={user.email}
      preferences={await notificationRepo.getPreferences(user.id)}
    />
  );
}
