"use client";

import { deleteAccount } from "@/services/auth/account-actions";
import { Button } from "@/ui/base/button";
import { Input } from "@/ui/base/input";
import { ConfirmDialog } from "@/ui/shared/confirm-dialog";
import { useState } from "react";

export function DeleteAccountButton() {
  const [password, setPassword] = useState("");

  return (
    <ConfirmDialog
      trigger={<Button variant="destructive">Delete my account</Button>}
      title="Delete your account?"
      description="This can't be undone. Settle up first if you owe money or are owed any. Enter your password to confirm."
      confirmLabel="Delete account"
      destructive
      onConfirm={async () => {
        if (!password) return "Enter your password.";
        const { error } = await deleteAccount(password);
        if (error) return error;
        window.location.assign("/login");
        return null;
      }}
    >
      <Input
        type="password"
        aria-label="Password"
        placeholder="Password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
    </ConfirmDialog>
  );
}
