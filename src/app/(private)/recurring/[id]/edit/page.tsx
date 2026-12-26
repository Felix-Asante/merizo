import { getActiveOrganizationId } from "@/lib/auth/server";
import { getRecurringFormData } from "@/services/expenses/recurring-actions";
import { ExpenseForm } from "@/ui/sections/dashboard/create-expense";
import { redirect } from "next/navigation";

export default async function EditRecurringPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const groupId = await getActiveOrganizationId();
  const data = groupId && (await getRecurringFormData(groupId, id));
  // Stopped, in another group, or added by someone else
  if (!data) redirect("/recurring");

  return <ExpenseForm data={data} />;
}
