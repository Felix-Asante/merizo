"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { DashboardData } from "@/types";
import { AvatarGroup } from "@/ui/shared/avatar";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";

/** Points to Settle up, where payments are confirmed. */
export function PaymentNotice({ data }: { data: DashboardData }) {
  const { paymentsToConfirm: payments, members } = data;
  const { format } = useCurrency();

  if (payments.length === 0) return null;

  const payers = [...new Set(payments.map((p) => p.fromMemberId))].map(
    (id) => members.find((m) => m.id === id)?.name ?? "Unknown",
  );
  const total = payments.reduce((sum, p) => sum + p.amount, 0);
  const [first, second] = payers;
  const names =
    payers.length === 1
      ? first
      : `${first} and ${payers.length === 2 ? second : `${payers.length - 1} others`}`;

  return (
    <Link
      href="/settle"
      className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-card p-4 sm:px-5 hover:bg-accent transition-colors"
    >
      <AvatarGroup names={payers} className="ring-card" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">
          {payments.length === 1
            ? "1 payment to confirm"
            : `${payments.length} payments to confirm`}
        </p>
        <p className="text-sm text-muted-foreground break-words">
          {names} paid you{" "}
          <span className="font-medium tabular-nums text-positive">
            {format(total)}
          </span>
        </p>
      </div>
      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  );
}
