import type { ReactNode } from "react";

export function Section({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-card border border-border/50 p-4 space-y-4">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {text && <p className="text-sm text-muted-foreground mt-1">{text}</p>}
      </div>
      {children}
    </section>
  );
}
