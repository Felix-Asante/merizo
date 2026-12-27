import { AppBrand } from "@/ui/shared/app-brand";
import { cn } from "@/ui/utils";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter } from "../landing/footer";
import { CONTAINER, HEADING } from "../landing/styles";

/** Contact, privacy and terms: a long receipt on the public page's cream. */
export function LegalPage({
  title,
  intro,
  updated,
  children,
}: {
  title: string;
  intro: string;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <div className="bg-paper text-ink overflow-x-clip">
      <header className={cn(CONTAINER, "flex h-16 items-center")}>
        <Link href="/" className="rounded-lg">
          <AppBrand />
        </Link>
      </header>
      <main className="mx-auto w-full max-w-3xl px-5 sm:px-8 pt-8 sm:pt-14 pb-20 sm:pb-28">
        <h1 className={HEADING}>{title}</h1>
        <p className="mt-4 text-lg sm:text-xl text-ink/80 text-pretty">
          {intro}
        </p>
        <div className="mt-10 drop-shadow-xl drop-shadow-ink/10">
          <div className="receipt-edge rounded-t-2xl bg-white px-6 sm:px-10 pt-2 pb-10 divide-y divide-dashed divide-ink/25">
            {children}
          </div>
        </div>
        {updated && (
          <p className="mt-8 text-sm text-ink/70">Last changed {updated}</p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "py-8 space-y-4 leading-relaxed text-ink/85 text-pretty",
        "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_strong]:font-medium [&_strong]:text-ink",
        "[&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-4",
      )}
    >
      <h2 className="font-display text-2xl font-medium text-ink">{title}</h2>
      {children}
    </section>
  );
}

/** Read when the app is built, see CONTACT_EMAIL in .env.example. */
export function ContactEmail() {
  const email = process.env.CONTACT_EMAIL;
  if (!email) return <strong>(contact email not set yet)</strong>;
  return (
    <a href={`mailto:${email}`} className="break-words">
      {email}
    </a>
  );
}
