"use client";

import { Button, buttonVariants } from "@/ui/base/button";
import { BillIllustration } from "@/ui/shared/bill-illustration";
import { JoinGroupModal } from "@/ui/shared/join-group-modal";
import Link from "next/link";
import { useState } from "react";
import { PendingRequests, type PendingRequest } from "./pending-requests";

export function NoGroupView({
  userName,
  pendingRequests,
}: {
  userName: string;
  pendingRequests: PendingRequest[];
}) {
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <PendingRequests requests={pendingRequests} />

      <section className="rounded-2xl bg-night overflow-hidden px-6 pt-10 sm:px-12 sm:pt-14 text-center">
        <h1 className="text-3xl sm:text-4xl font-medium text-balance">
          Who are you splitting with?
        </h1>
        <p className="mt-3 text-foreground/75 text-pretty max-w-md mx-auto">
          Make a group for a trip, your friends or your home. Or join one that
          somebody already made.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
          <Link
            href="/groups/create"
            className={buttonVariants({ size: "lg" })}
          >
            Create a group
          </Link>
          <Button
            size="lg"
            variant="outline"
            onClick={() => setJoinOpen(true)}
          >
            Join with a code
          </Button>
        </div>
        <BillIllustration
          people={[userName]}
          className="w-64 sm:w-80 mx-auto mt-8"
        />
      </section>

      <JoinGroupModal open={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}
