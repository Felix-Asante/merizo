"use client";

import { useCurrency } from "@/hooks/use-currency";
import type { SettlementSuggestion } from "@/lib/settlement-engine";
import type { SettleMember } from "@/types/settlement";
import { Button } from "@/ui/base/button";
import { UserAvatar } from "@/ui/shared/avatar";

interface SettlementOptionsProps<T extends SettlementSuggestion> {
  suggestions: T[];
  members: SettleMember[];
  currentUserMemberId: string;
  isAdmin: boolean;
  onSettle: (suggestion: T) => void;
}

export function SettlementOptions<T extends SettlementSuggestion>({
  suggestions,
  members,
  currentUserMemberId: me,
  isAdmin,
  onSettle,
}: SettlementOptionsProps<T>) {
  const { format } = useCurrency();
  const getName = (id: string) =>
    members.find((m) => m.id === id)?.name ?? "Unknown";

  const groups = [
    {
      title: "You need to pay",
      items: suggestions.filter((s) => s.from === me),
      label: (s: T) => getName(s.to),
      avatar: (s: T) => getName(s.to),
    },
    {
      title: "You'll receive",
      items: suggestions.filter((s) => s.to === me),
      label: (s: T) => `From ${getName(s.from)}`,
      avatar: (s: T) => getName(s.from),
    },
    {
      title: "Between others",
      items: suggestions.filter((s) => s.from !== me && s.to !== me),
      label: (s: T) => `${getName(s.from)} pays ${getName(s.to)}`,
      avatar: (s: T) => getName(s.from),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <>
      {groups.map(({ title, items, label, avatar }) => (
        <section
          key={title}
          className="rounded-2xl bg-card border border-border/50 p-4 pb-1"
        >
          <h2 className="text-sm font-semibold text-muted-foreground">
            {title}
          </h2>
          <ul className="divide-y divide-border">
            {items.map((suggestion) => {
              const isMine = suggestion.from === me || suggestion.to === me;
              return (
                <li
                  key={`${suggestion.from}-${suggestion.to}`}
                  className="flex items-center gap-3 py-3"
                >
                  <UserAvatar name={avatar(suggestion)} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {label(suggestion)}
                    </p>
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {format(suggestion.amount)}
                    </p>
                  </div>
                  {(isMine || isAdmin) && (
                    <Button
                      size="sm"
                      variant={suggestion.from === me ? "default" : "outline"}
                      className="rounded-xl shrink-0"
                      aria-label={`Settle: ${label(suggestion)}`}
                      onClick={() => onSettle(suggestion)}
                    >
                      Settle
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
