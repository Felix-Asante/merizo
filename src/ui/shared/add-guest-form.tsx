"use client";

import { addGuest } from "@/services/groups/manage-actions";
import { Button } from "@/ui/base/button";
import { Input } from "@/ui/base/input";
import { useState, useTransition } from "react";
import { toast } from "sonner";

/** Adds someone by name. They can take over their place when they sign up. */
export function AddGuestForm({ groupId }: { groupId: string }) {
  const [name, setName] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        const { error } = await addGuest(groupId, name);
        if (error !== null) {
          toast.error(error);
          return;
        }
        toast.success(`${name.trim()} added`, {
          description: "You can split expenses with them now.",
        });
        setName("");
      } catch {
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        aria-label="Name"
        placeholder="Their name"
        autoComplete="off"
        maxLength={50}
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="h-10 rounded-[10px]"
      />
      <Button
        type="submit"
        variant="outline"
        disabled={isPending || !name.trim()}
        className="h-10 rounded-[10px]"
      >
        Add
      </Button>
    </form>
  );
}
