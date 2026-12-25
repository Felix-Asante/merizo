import { isAuthenticated } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { DashboardLayout } from "@/ui/shared/layouts/dashboard-layout";

export default async function PrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAuthenticated())) redirect("/login");

  return <DashboardLayout>{children}</DashboardLayout>;
}
