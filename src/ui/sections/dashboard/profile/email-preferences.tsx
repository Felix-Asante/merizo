"use client";

import type { EmailPreferences as Preferences } from "@/lib/db/pg/drizzle/notification-repo";
import { updateEmailPreferences } from "@/services/auth/account-actions";
import { Switch } from "@/ui/base/switch";
import { useState, useTransition } from "react";
import { toast } from "sonner";

const OPTIONS: { key: keyof Preferences; label: string; text: string }[] = [
  {
    key: "emailPayments",
    label: "Payments and reminders",
    text: "When someone pays you, says a payment didn't arrive, or reminds you to pay.",
  },
  {
    key: "emailSummary",
    label: "Weekly summary",
    text: "What you owe and what's new in your groups, once a week.",
  },
];

export function EmailPreferences({ initial }: { initial: Preferences }) {
  const [values, setValues] = useState(initial);
  const [isPending, startTransition] = useTransition();

  const handleChange = (key: keyof Preferences, checked: boolean) => {
    const next = { ...values, [key]: checked };
    setValues(next);
    startTransition(async () => {
      const { error } = await updateEmailPreferences(next).catch(() => ({
        error: "Something went wrong. Please try again.",
      }));
      if (error) {
        setValues(values);
        toast.error(error);
      }
    });
  };

  return (
    <div className="space-y-5">
      {OPTIONS.map(({ key, label, text }) => (
        <label key={key} className="flex items-start gap-4">
          <span className="flex-1">
            <span className="block text-sm font-medium">{label}</span>
            <span className="block text-sm text-muted-foreground text-pretty">
              {text}
            </span>
          </span>
          <Switch
            className="mt-0.5"
            checked={values[key]}
            disabled={isPending}
            onCheckedChange={(checked) => handleChange(key, checked)}
          />
        </label>
      ))}
    </div>
  );
}
