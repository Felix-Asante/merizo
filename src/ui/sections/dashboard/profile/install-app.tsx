"use client";

import { Button } from "@/ui/base/button";
import { SettingsRow } from "@/ui/shared/settings-row";
import {
  getInstallMethod,
  openInstallPrompt,
  subscribeToInstall,
} from "@/utils/install-prompt";
import { DownloadIcon, ShareIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

export function InstallApp() {
  const method = useSyncExternalStore(
    subscribeToInstall,
    getInstallMethod,
    () => null,
  );
  if (!method) return null;

  return (
    <SettingsRow
      title="Install Merizo"
      text="Opens from its own icon, without the browser around it."
    >
      {method === "button" ? (
        <Button variant="outline" onClick={openInstallPrompt}>
          <DownloadIcon className="size-4" />
          Install app
        </Button>
      ) : (
        <ol className="list-decimal pl-5 space-y-2 text-sm marker:text-muted-foreground">
          <li>
            Tap{" "}
            <ShareIcon aria-hidden className="inline size-4 align-text-bottom" />{" "}
            Share in your browser. It can be inside the menu.
          </li>
          <li>Choose “Add to Home Screen”.</li>
          <li>Tap Add.</li>
        </ol>
      )}
    </SettingsRow>
  );
}
