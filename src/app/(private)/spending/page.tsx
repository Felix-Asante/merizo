import { getActiveOrganizationId } from "@/lib/auth/server";
import { getSpending } from "@/services/expenses/spending-actions";
import { Spending } from "@/ui/sections/dashboard/spending";
import { redirect } from "next/navigation";

export default async function SpendingPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const groupId = await getActiveOrganizationId();
  if (!groupId) redirect("/home");

  const { month } = await searchParams;
  return (
    <Spending
      data={await getSpending(groupId, typeof month === "string" ? month : undefined)}
    />
  );
}
