import { UserAvatar } from "@/ui/shared/avatar";
import { PageNavbar } from "@/ui/shared/navigation/page-navbar";
import { SettingsRow } from "@/ui/shared/settings-row";
import { ChangePasswordForm } from "./change-password-form";
import type { EmailPreferences as Preferences } from "@/lib/db/pg/drizzle/notification-repo";
import { DeleteAccountButton } from "./delete-account-button";
import { EmailPreferences } from "./email-preferences";
import { InstallApp } from "./install-app";
import { LogoutButton } from "./logout-button";
import { ProfileNameForm } from "./profile-name-form";
import Link from "next/link";

export function ProfilePage({
  name,
  email,
  preferences,
}: {
  name: string;
  email: string;
  preferences: Preferences;
}) {
  return (
    <div className="max-w-3xl mx-auto">
      <PageNavbar title="Profile">
        <LogoutButton />
      </PageNavbar>

      <div className="flex items-center gap-4 mb-2">
        <UserAvatar name={name} size="lg" />
        <div className="min-w-0">
          <p className="text-lg font-medium truncate">{name}</p>
          <p className="text-sm text-muted-foreground truncate">{email}</p>
        </div>
      </div>

      <SettingsRow title="Name" text="How people in your groups see you.">
        <ProfileNameForm name={name} />
      </SettingsRow>

      <SettingsRow title="Emails" text="What we write to you about.">
        <EmailPreferences initial={preferences} />
      </SettingsRow>

      <SettingsRow
        title="Password"
        text="Changing it logs you out on your other devices."
      >
        <ChangePasswordForm email={email} />
      </SettingsRow>

      <InstallApp />

      <SettingsRow
        title="Delete account"
        text="Removes your name, email and access."
      >
        <p className="text-sm text-muted-foreground mb-4 text-pretty">
          Expenses you shared stay in your groups under &quot;Deleted
          user&quot;, so other people&apos;s balances don&apos;t change. Groups
          where you&apos;re the only member are deleted.
        </p>
        <DeleteAccountButton />
      </SettingsRow>

      <nav
        aria-label="The small print"
        className="flex gap-6 py-6 text-sm text-muted-foreground"
      >
        <Link href="/privacy" className="hover:text-foreground">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-foreground">
          Terms
        </Link>
        <Link href="/contact" className="hover:text-foreground">
          Contact
        </Link>
      </nav>
    </div>
  );
}
