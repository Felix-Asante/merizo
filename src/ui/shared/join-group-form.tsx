"use client";

import { Button } from "@/ui/base/button";
import { Input } from "@/ui/base/input";
import { getJoinPath } from "@/utils/group/join-path";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

export function JoinGroupForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError("Please enter a group code");
      return;
    }
    // The join page says which group it is, and handles the request
    router.push(getJoinPath(code.trim()));
  };

  return (
    <form onSubmit={handleSubmit} className="px-4 lg:px-5 pb-6 space-y-4">
      <p className="text-sm text-muted-foreground">
        Enter the code a member shared with you. A group admin approves your
        request.
      </p>
      <div>
        <Input
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError("");
          }}
          aria-label="Group code"
          placeholder="Enter group code"
          autoCapitalize="characters"
          autoComplete="off"
          className="h-11 rounded-[10px]"
          autoFocus
        />
        {error && <p className="text-xs text-destructive mt-1.5">{error}</p>}
      </div>
      <Button type="submit" className="w-full h-11">
        Continue
      </Button>
    </form>
  );
}
