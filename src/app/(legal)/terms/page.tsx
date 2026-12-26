import {
  ContactEmail,
  LegalPage,
  LegalSection,
} from "@/ui/sections/legal";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms - Merizo" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      intro="The deal between you and Merizo, in plain words. By creating an account you agree to it."
      updated="December 26, 2026"
    >
      <LegalSection title="What Merizo is">
        <p>
          Merizo is a free side project by Web Dev with Felix (&quot;I&quot; on
          this page). It keeps track of shared costs and works out who owes
          whom.
        </p>
        <p>
          It doesn&apos;t move money, hold money or collect debts. You pay each
          other outside Merizo, and what people owe is between them. Check the
          numbers before you pay.
        </p>
      </LegalSection>

      <LegalSection title="Your account">
        <ul>
          <li>You need to be at least 16.</li>
          <li>Use an email address that&apos;s yours.</li>
          <li>
            Keep your password to yourself. Tell me if you think someone else
            got in.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Play fair">
        <ul>
          <li>Only add people who are fine with it.</li>
          <li>
            Don&apos;t use Merizo to harass or mislead anyone, or for anything
            illegal.
          </li>
          <li>
            Don&apos;t try to break it, overload it or reach other people&apos;s
            data.
          </li>
        </ul>
        <p>I can close accounts that do.</p>
      </LegalSection>

      <LegalSection title="Your data">
        <p>
          What you add stays yours. Merizo only uses it to run the app, as the{" "}
          <Link href="/privacy">privacy policy</Link> explains. People in your
          group can see it, and group admins can change or delete it.
        </p>
      </LegalSection>

      <LegalSection title="No guarantees">
        <p>
          I do my best to keep Merizo working and correct, but it&apos;s free
          and comes as it is. It can have mistakes, be offline or lose data, so
          download a spreadsheet of anything you can&apos;t afford to lose.
        </p>
        <p>
          As far as the law allows, I&apos;m not responsible for losses from
          using Merizo. Nothing here takes away rights the law gives you.
        </p>
      </LegalSection>

      <LegalSection title="Ending it">
        <p>
          You can delete your account in your Profile at any time. If Merizo
          ever shuts down, you&apos;ll get an email first, with time to download
          your data.
        </p>
      </LegalSection>

      <LegalSection title="Changes and questions">
        <p>
          You&apos;ll get an email before any change to these terms that really
          affects you. Questions? Write to <ContactEmail />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
