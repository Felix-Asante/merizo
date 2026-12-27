"use client";

import { getGroupTypeIcon } from "@/config/group-type-icons";
import { setActiveGroupClient } from "@/services/groups/groups-service-client";
import type { UserGroup } from "@/types/groups";
import { JoinGroupModal } from "@/ui/shared/join-group-modal";
import { cn } from "@/ui/utils";
import {
  CheckIcon,
  ChevronsUpDownIcon,
  KeyRoundIcon,
  PlusIcon,
  SettingsIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Popover } from "radix-ui";
import { createElement, useState, useTransition } from "react";
import { toast } from "sonner";

interface GroupSwitcherProps {
  groups: UserGroup[];
  activeGroupId: string | null;
  className?: string;
}

const ROW =
  "w-full flex items-center gap-3 h-10 px-2 rounded-lg text-sm text-left hover:bg-accent transition-colors";

export function GroupSwitcher({
  groups,
  activeGroupId,
  className,
}: GroupSwitcherProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const active = groups.find((g) => g.id === activeGroupId);

  const go = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  const handleSelect = (groupId: string) => {
    setOpen(false);
    if (groupId === activeGroupId) return;
    startTransition(async () => {
      try {
        await setActiveGroupClient(groupId);
        router.push("/home");
        router.refresh();
      } catch {
        toast.error("Couldn't switch groups. Please try again.");
      }
    });
  };

  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          aria-label={
            active ? `Group: ${active.name}. Switch group` : "Choose a group"
          }
          className={cn(
            "flex items-center gap-3 min-w-0 h-12 px-2 rounded-[10px] text-left hover:bg-accent transition-colors",
            isPending && "opacity-50",
            className,
          )}
        >
          <span className="flex items-center justify-center size-8 rounded-lg bg-night text-primary shrink-0">
            {createElement(getGroupTypeIcon(active?.type), {
              className: "size-4",
            })}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-medium truncate">
              {active?.name ?? "Choose a group"}
            </span>
            {active && (
              <span className="block text-xs text-muted-foreground">
                {active.memberCount}{" "}
                {active.memberCount === 1 ? "member" : "members"}
              </span>
            )}
          </span>
          <ChevronsUpDownIcon className="size-4 text-muted-foreground shrink-0" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={8}
            className="z-50 w-72 rounded-xl bg-popover border shadow-xl p-1 data-[state=open]:animate-in data-[state=open]:fade-in-0"
          >
            <div className="max-h-72 overflow-y-auto">
              {groups.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  aria-current={group.id === activeGroupId || undefined}
                  onClick={() => handleSelect(group.id)}
                  className={ROW}
                >
                  {createElement(getGroupTypeIcon(group.type), {
                    className: "size-4 text-muted-foreground shrink-0",
                  })}
                  <span className="flex-1 truncate">{group.name}</span>
                  {group.id === activeGroupId && (
                    <CheckIcon className="size-4 text-primary shrink-0" />
                  )}
                </button>
              ))}
            </div>
            <div className="border-t mt-1 pt-1">
              {active && (
                <button type="button" className={ROW} onClick={() => go("/group")}>
                  <SettingsIcon className="size-4 text-muted-foreground" />
                  Manage {active.name.length > 20 ? "group" : active.name}
                </button>
              )}
              <button
                type="button"
                className={ROW}
                onClick={() => go("/groups/create")}
              >
                <PlusIcon className="size-4 text-muted-foreground" />
                Create a group
              </button>
              <button
                type="button"
                className={ROW}
                onClick={() => {
                  setOpen(false);
                  setJoinOpen(true);
                }}
              >
                <KeyRoundIcon className="size-4 text-muted-foreground" />
                Join with a code
              </button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <JoinGroupModal open={joinOpen} onClose={() => setJoinOpen(false)} />
    </>
  );
}
