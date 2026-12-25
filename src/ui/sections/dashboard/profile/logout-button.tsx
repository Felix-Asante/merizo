"use client";

import { authService } from "@/services/auth/auth-service";
import { Button } from "@/ui/base/button";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import { LogOutIcon } from "lucide-react";

export function LogoutButton() {
  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" className="w-full h-11 rounded-xl">
          <LogOutIcon className="size-4" />
          Log out
        </Button>
      }
      title="Log out?"
      description="You'll need your email and password to log in again."
      confirmLabel="Log out"
      onConfirm={async () => {
        await authService.logout();
        // A full page load also clears everything cached in the browser
        window.location.assign("/login");
        return null;
      }}
    />
  );
}
