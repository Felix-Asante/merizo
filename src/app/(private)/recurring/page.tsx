import { getActiveOrganizationId } from "@/lib/auth/server";
import { getRecurringExpenses } from "@/services/expenses/recurring-actions";
import { RecurringList } from "@/ui/sections/dashboard/recurring";
import { redirect } from "next/navigation";

export default async function RecurringPage() {
  const groupId = await getActiveOrganizationId();
  if (!groupId) redirect("/home");

  return (
    <RecurringList groupId={groupId} data={await getRecurringExpenses(groupId)} />
  );
}
