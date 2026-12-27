import { getActiveOrganizationId } from "@/lib/auth/server";
import { getGroupSpreadsheet } from "@/services/expenses/export";
import { toDateString } from "@/services/expenses/save-expense";
import { UserError } from "@/utils/errors/user-error";
import { redirect } from "next/navigation";

export async function GET() {
  const groupId = await getActiveOrganizationId();
  if (!groupId) redirect("/home");

  try {
    const { file, groupName } = await getGroupSpreadsheet(groupId);
    // Headers only take plain letters
    const name = groupName
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const fileName = ["merizo", name, toDateString(new Date())]
      .filter(Boolean)
      .join("-");

    return new Response(file, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}.xlsx"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof UserError) {
      return new Response(error.message, { status: 403 });
    }
    throw error;
  }
}
