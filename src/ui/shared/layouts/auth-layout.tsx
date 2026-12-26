import Link from "next/link";
import type { ReactNode } from "react";
import { AppBrand } from "../app-brand";
import { BillPile } from "../bill-pile";

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
  footerText?: string;
  footerLink?: string;
  footerLinkText?: string;
}

/** The form next to a pile of shared bills. On phones the bills sit on top. */
export function AuthLayout({
  children,
  title,
  description,
  footerText,
  footerLink,
  footerLinkText,
}: AuthLayoutProps) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <aside className="relative overflow-hidden bg-night h-52 sm:h-64 lg:h-auto lg:sticky lg:top-0 lg:max-h-dvh">
        <Link
          href="/"
          className="absolute left-5 top-5 lg:left-12 lg:top-10 z-10 rounded-lg"
        >
          <AppBrand />
        </Link>
        <div className="hidden lg:block absolute left-12 right-12 top-[18%] z-10 max-w-lg">
          <p className="font-display text-5xl leading-[1.05] font-medium text-balance">
            Split any bill, skip the maths
          </p>
          <p className="mt-5 text-lg text-foreground/75 text-pretty max-w-md">
            Dinner, a weekend away, this month&apos;s rent. Add what you paid
            and Merizo works out who owes what.
          </p>
        </div>
        <BillPile className="absolute inset-x-0 top-20 lg:top-[52%]" />
      </aside>

      <main className="flex items-start lg:items-center justify-center px-5 py-8 sm:py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-medium text-balance break-words">
            {title}
          </h1>
          {description && (
            <p className="mt-2 text-muted-foreground text-pretty break-words">
              {description}
            </p>
          )}

          <div className="mt-8">{children}</div>

          {footerLink && (
            <p className="mt-8 text-sm text-muted-foreground">
              {footerText}{" "}
              <Link
                href={footerLink}
                className="font-medium text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground transition-colors"
              >
                {footerLinkText}
              </Link>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
