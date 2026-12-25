"use client";

import { setActiveGroupClient } from "@/services/groups/groups-service-client";
import { joinGroupWithCode } from "@/services/groups/groups-service-server";
import { Button, buttonVariants } from "@/ui/base/button";
import { AppBrand } from "@/ui/shared/app-brand";
import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

interface JoinGroupProps {
  code: string;
  group: { id: string; name: string } | null;
  isMember: boolean;
}

export function JoinGroup({ code, group, isMember }: JoinGroupProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleOpen = (groupId: string) => {
    startTransition(async () => {
      try {
        if (!isMember) {
          const result = await joinGroupWithCode(code);
          if (!result.success) throw new Error("Failed to join");
        }
        await setActiveGroupClient(groupId);
        router.push("/");
      } catch {
        toast.error("Could not open the group. Please try again.");
      }
    });
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] bg-card border border-border rounded-2xl p-8 flex flex-col items-center text-center gap-6">
        <AppBrand />
        {group ? (
          <>
            <div>
              <h1 className="text-2xl font-semibold mb-2">{group.name}</h1>
              <p className="text-sm text-muted-foreground">
                {isMember
                  ? "You're already a member of this group."
                  : "You've been invited to share expenses in this group."}
              </p>
            </div>
            <Button
              className="w-full h-11"
              disabled={isPending}
              onClick={() => handleOpen(group.id)}
            >
              {isPending && <Loader2Icon className="size-4 animate-spin" />}
              {isMember ? "Open Group" : "Join Group"}
            </Button>
          </>
        ) : (
          <>
            <div>
              <h1 className="text-2xl font-semibold mb-2">Invite not found</h1>
              <p className="text-sm text-muted-foreground">
                This invite link isn&apos;t valid. Ask for a new one.
              </p>
            </div>
            <Link href="/" className={buttonVariants({ className: "w-full h-11" })}>
              Go to Home
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
