import { getActiveOrganizationId } from "@/lib/auth/server";
import { getExpenseFormData } from "@/services/expenses/expense-actions";
import { ExpenseForm } from "@/ui/sections/dashboard/create-expense";
import { redirect } from "next/navigation";

export default async function EditExpensePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const groupId = await getActiveOrganizationId();
  const data = groupId && (await getExpenseFormData(groupId, id));
  // Deleted, in another group, or in a closed month
  if (!data) redirect(`/expenses/${id}`);

  return <ExpenseForm data={data} />;
}
