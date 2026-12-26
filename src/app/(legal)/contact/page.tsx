import {
  ContactEmail,
  LegalPage,
  LegalSection,
} from "@/ui/sections/legal";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Contact - Merizo" };

export default function ContactPage() {
  return (
    <LegalPage
      title="Say hello"
      intro="Merizo is a side project by Web Dev with Felix, so your message goes straight to the person who builds it."
    >
      <LegalSection title="Write to me">
        <p>
          <ContactEmail />
        </p>
        <p>
          Questions, ideas and complaints are all welcome. If something broke,
          say what you were doing and what you saw. Never send your password.
        </p>
      </LegalSection>
      <LegalSection title="Quicker without me">
        <ul>
          <li>
            <strong>Can&apos;t log in?</strong>{" "}
            <Link href="/forgot-password">Set a new password</Link>.
          </li>
          <li>
            <strong>Too many emails?</strong> Turn them off in your Profile,
            under Emails.
          </li>
          <li>
            <strong>Want to leave?</strong> Delete your account at the bottom of
            your Profile.
          </li>
          <li>
            <strong>Wrong amount?</strong> Ask whoever added the expense, or a
            group admin, to fix it.
          </li>
        </ul>
      </LegalSection>
    </LegalPage>
  );
}
