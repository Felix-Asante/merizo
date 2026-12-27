import { getActiveOrganizationId } from "@/lib/auth/server";
import { getExpenseFormData } from "@/services/expenses/expense-actions";
import { ExpenseForm } from "@/ui/sections/dashboard/create-expense";
import { REPEAT_FREQUENCIES } from "@/utils/expense/recurrence";
import { redirect } from "next/navigation";

export default async function CreateExpensePage({
  searchParams,
}: {
  searchParams: Promise<{ repeat?: string | string[] }>;
}) {
  const groupId = await getActiveOrganizationId();
  const data = groupId && (await getExpenseFormData(groupId));
  if (!data) redirect("/home");

  const { repeat } = await searchParams;
  return (
    <ExpenseForm
      data={data}
      defaultRepeat={REPEAT_FREQUENCIES.find((f) => f === repeat)}
    />
  );
}
