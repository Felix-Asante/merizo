import type { ReactNode } from "react";

/** A setting with its explanation on the left and its controls on the right. */
export function SettingsRow({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid grid-cols-1 gap-4 py-8 border-b last:border-b-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-10">
      <div>
        <h2 className="text-lg font-medium">{title}</h2>
        {text && (
          <p className="mt-1 text-sm text-muted-foreground text-pretty">
            {text}
          </p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
