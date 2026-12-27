import { DAYS_UNTIL_ERASED } from "@/lib/db/pg/drizzle/cleanup-repo";
import {
  ContactEmail,
  LegalPage,
  LegalSection,
} from "@/ui/sections/legal";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy - Merizo" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="Merizo stores what it needs to split your bills. No ads, no tracking, and your data is never sold."
      updated="December 27, 2026"
    >
      <LegalSection title="Who is responsible">
        <p>
          Merizo is a personal side project by Web Dev with Felix (&quot;I&quot;
          on this page). For anything about your data, write to{" "}
          <ContactEmail />.
        </p>
      </LegalSection>

      <LegalSection title="What Merizo stores">
        <ul>
          <li>
            <strong>Your account:</strong> name, email address, which emails you
            want, and your password in a scrambled form nobody can read.
          </li>
          <li>
            <strong>Your groups:</strong> their name, currency and members, and
            requests to join.
          </li>
          <li>
            <strong>Your expenses and payments:</strong> titles, notes, amounts,
            dates, categories, who paid and who owes. Merizo never sees your
            bank or card details.
          </li>
          <li>
            <strong>A history of changes:</strong> who added, changed or deleted
            what in a group, and when.
          </li>
          <li>
            <strong>Your logins:</strong> the IP address and browser of each
            device you&apos;re logged in on, to keep your account safe. The IP
            address of recent requests like logging in or signing up is also kept
            for about a day, to stop people guessing passwords.
          </li>
          <li>
            <strong>Emails sent:</strong> when you last got a payment reminder
            or weekly summary, so you don&apos;t get too many.
          </li>
        </ul>
        <p>
          Merizo&apos;s own error logs can also contain a name, email address or IP address. They
          are only used to fix problems.
        </p>
      </LegalSection>

      <LegalSection title="If a friend added you">
        <p>
          People can add you to a group by name, or invite you by email, before
          you have an account. Merizo then stores that name or address and the
          expenses you&apos;re part of. If you don&apos;t want that, ask your
          friend to remove you, or write to me.
        </p>
      </LegalSection>

      <LegalSection title="Why it&apos;s stored">
        <ul>
          <li>
            <strong>To run the app you signed up for:</strong> your account,
            groups, expenses, payments and the emails about them.
          </li>
          <li>
            <strong>Because there&apos;s a fair reason to:</strong> logins and
            error logs keep Merizo safe and working, and names of people without
            an account let a group split its bills.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Who can see it">
        <ul>
          <li>
            <strong>People in your groups</strong> see your name and everything
            in that group. Group admins also see the email addresses of members,
            of people invited to the group and of people asking to join.
          </li>
          <li>
            <strong>Companies that run Merizo&apos;s technology</strong> process
            data for me: the hosting and database providers, and Resend, which
            delivers the emails. Resend is based in the United States, so your
            email address and the content of those emails can be handled there.
          </li>
          <li>
            <strong>Sentry,</strong> a company based in the United States, gets
            a report when something breaks: what went wrong, where in the code
            and on which screen. Names, email addresses, expense titles, amounts
            and invite links are left out. Reports sent by your browser reach
            Sentry with your IP address, like any request, but Merizo asks it
            not to store it.
          </li>
          <li>
            <strong>Me,</strong> when I need to fix a problem or answer you.
          </li>
          <li>
            <strong>Authorities,</strong> only when the law requires it.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          One cookie keeps you logged in. Your browser also remembers who paid
          and how you split last time, to fill in the next expense. There are no
          tracking or advertising cookies, so there&apos;s no banner to click
          away.
        </p>
      </LegalSection>

      <LegalSection title="How long it&apos;s kept">
        <ul>
          <li>
            <strong>Deleted groups, expenses and payments</strong> disappear
            from the app right away and are erased {DAYS_UNTIL_ERASED} days
            later. The group&apos;s history still says that a payment was
            recorded and undone.
          </li>
          <li>
            <strong>Your account:</strong> when you delete it, your name, email
            address, password and logins are erased right away. Expenses you
            shared stay in your groups under &quot;Deleted user&quot;, so other
            people&apos;s balances don&apos;t change.
          </li>
          <li>
            <strong>Email invites</strong> are erased {DAYS_UNTIL_ERASED} days
            after they expire.
          </li>
          <li>
            <strong>Everything else</strong> is kept while your account or group
            exists.
          </li>
        </ul>
        <p>Backups and error logs can hold copies for a little longer.</p>
      </LegalSection>

      <LegalSection title="Your choices">
        <p>
          In the app you can change your name, turn off emails, download a
          group&apos;s expenses as a spreadsheet, and delete your account. You
          can also ask me for a copy of your data, to correct or erase it, or to
          stop using it. If you&apos;re unhappy with the answer, you can
          complain to the data protection authority where you live.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>Merizo is for people aged 16 and over.</p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          If this policy changes, the date below changes too. You&apos;ll get an
          email before any change that really affects you.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
