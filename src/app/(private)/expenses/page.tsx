import { getActiveOrganizationId } from "@/lib/auth/server";
import { getExpenseFormData } from "@/services/expenses/expense-actions";
import { ExpenseForm } from "@/ui/sections/dashboard/create-expense";
import { redirect } from "next/navigation";

export default async function CreateExpensePage() {
  const groupId = await getActiveOrganizationId();
  const data = groupId && (await getExpenseFormData(groupId));
  if (!data) redirect("/");

  return <ExpenseForm data={data} />;
}
