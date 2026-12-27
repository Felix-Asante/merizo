import { buttonVariants } from "@/ui/base/button";
import Link from "next/link";

export default function PrivateNotFound() {
  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-card p-8 flex flex-col items-center text-center">
      <h1 className="text-sm font-medium mb-1">We couldn&apos;t find this</h1>
      <p className="text-xs text-muted-foreground mb-4">
        It may have been deleted, or it belongs to another group.
      </p>
      <Link
        href="/home"
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        Go to home
      </Link>
    </div>
  );
}
