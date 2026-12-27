"use client";

import { Button } from "@/ui/base/button";
import { Input } from "@/ui/base/input";
import { REGEX_PATTERNS } from "@/validation/validation-helpers";
import { MAX_INVITE_EMAILS } from "@/validation/group-validation";
import { MailIcon, PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";

interface EmailListInputProps {
  emails: string[];
  onChange: (emails: string[]) => void;
}

export function EmailListInput({ emails, onChange }: EmailListInputProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const addEmail = () => {
    const email = value.trim().toLowerCase();
    if (!email) return;

    if (!REGEX_PATTERNS.Email.test(email)) {
      setError("Please enter a valid email");
      return;
    }
    if (emails.includes(email)) {
      setError("Email already added");
      return;
    }
    if (emails.length >= MAX_INVITE_EMAILS) {
      setError(`You can invite ${MAX_INVITE_EMAILS} people at a time`);
      return;
    }

    onChange([...emails, email]);
    setValue("");
    setError("");
  };

  return (
    <div className="space-y-3">
      <div>
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <MailIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="email"
              aria-label="Email address"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addEmail();
                }
              }}
              placeholder="name@example.com"
              className="h-10 rounded-[10px] pl-9"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            aria-label="Add email"
            onClick={addEmail}
            className="h-10 rounded-[10px] px-3"
          >
            <PlusIcon className="size-4" />
          </Button>
        </div>
        {error && <p className="text-xs text-destructive mt-1.5">{error}</p>}
      </div>

      {emails.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {emails.map((email) => (
            <span
              key={email}
              className="inline-flex items-center gap-1.5 max-w-full px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-sm"
            >
              <span className="truncate">{email}</span>
              <button
                type="button"
                aria-label={`Remove ${email}`}
                onClick={() => onChange(emails.filter((e) => e !== email))}
                className="p-0.5 rounded hover:bg-primary/20 transition-colors"
              >
                <XIcon className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
