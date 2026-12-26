"use client";

import { cn } from "@/ui/utils";
import { Loader2Icon } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="dark"
    // Sonner makes the list as wide as the screen but starts it 16px in
    className="max-[600px]:w-auto!"
    duration={5000}
    icons={{
      success: (
        <ToastIcon
          path="M6.5 12.5l4 4 7.5-8.5"
          className="bg-primary text-primary-foreground"
        />
      ),
      error: (
        <ToastIcon
          path="M8 8l8 8M16 8l-8 8"
          className="bg-destructive text-[oklch(0.2_0.05_25)]"
        />
      ),
      warning: (
        <ToastIcon
          path="M12 6.5v7M12 17.5v.01"
          className="bg-amber-300 text-ink"
        />
      ),
      info: (
        <ToastIcon
          path="M12 11v6.5M12 6.5v.01"
          className="bg-foreground text-ink"
        />
      ),
      loading: <Loader2Icon className="size-6 m-2 animate-spin" />,
    }}
    toastOptions={{
      unstyled: true,
      classNames: {
        toast: cn(
          "w-full! flex items-center gap-4 rounded-xl p-4 text-foreground",
          "bg-popover ring-1 ring-foreground/15 shadow-[0_16px_48px_rgb(0_0_0/0.6)]",
          // Only the newest shows its text while they're stacked
          "data-[expanded=false]:data-[front=false]:*:opacity-0",
        ),
        success: "bg-[oklch(0.3_0.065_135)]! ring-primary/35!",
        error: "bg-[oklch(0.28_0.065_25)]! ring-destructive/40!",
        content: "flex-1 min-w-0",
        title: "text-base font-semibold leading-snug text-pretty break-words",
        description: "mt-0.5 text-sm text-foreground/75 line-clamp-2 break-words",
        actionButton:
          "shrink-0 h-10 px-4 rounded-[10px] bg-foreground text-ink text-sm font-semibold cursor-pointer hover:bg-foreground/85 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
      },
    }}
    style={{ "--width": "24rem" } as React.CSSProperties}
    {...props}
  />
);

/** A sign that draws itself, so the eye goes to it first. */
function ToastIcon({ path, className }: { path: string; className: string }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center size-10 shrink-0 rounded-full motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-300",
        className,
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-6"
      >
        <path
          d={path}
          pathLength={1}
          strokeDasharray={1}
          className="motion-safe:animate-[draw_400ms_200ms_ease-out_backwards]"
        />
      </svg>
    </span>
  );
}

export { Toaster };
