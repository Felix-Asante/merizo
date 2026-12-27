import { getActiveOrganizationId } from "@/lib/auth/server";
import { getExpenseDetails } from "@/services/expenses/expense-actions";
import { ExpenseDetailsPage } from "@/ui/sections/dashboard/expense-details";
import { notFound, redirect } from "next/navigation";

export default async function ExpensePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const groupId = await getActiveOrganizationId();
  if (!groupId) redirect("/home");

  const expense = await getExpenseDetails(groupId, (await params).id);
  if (!expense) notFound();

  return <ExpenseDetailsPage expense={expense} groupId={groupId} />;
}
