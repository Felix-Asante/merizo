import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import type { ReactNode } from "react";
import { ChangePasswordForm } from "./change-password-form";
import { DeleteAccountButton } from "./delete-account-button";
import { LogoutButton } from "./logout-button";
import { ProfileNameForm } from "./profile-name-form";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-card border border-border/50 p-4 space-y-4">
      <h2 className="text-sm font-semibold text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function ProfilePage({ name, email }: { name: string; email: string }) {
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <PageNavbar title="Profile" />

      <Section title="Your details">
        <p className="text-sm break-all">{email}</p>
        <ProfileNameForm name={name} />
      </Section>

      <Section title="Change password">
        <ChangePasswordForm email={email} />
      </Section>

      <LogoutButton />

      <Section title="Delete account">
        <p className="text-sm text-muted-foreground">
          This removes your name, email and access. Expenses you shared stay in
          your groups under &quot;Deleted user&quot;, so other people&apos;s
          balances don&apos;t change. Groups where you&apos;re the only member
          are deleted.
        </p>
        <DeleteAccountButton />
      </Section>
    </div>
  );
}
