"use client";

import { captureException } from "@sentry/nextjs";
import { useEffect } from "react";

import { Button } from "@/ui/base/button";

export default function PrivateError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    // Errors with a digest happened on the server, which already reported them
    if (!error.digest) captureException(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="max-w-2xl mx-auto rounded-2xl bg-card border border-destructive/20 p-8 flex flex-col items-center text-center"
    >
      <h1 className="text-sm font-medium mb-1">We couldn&apos;t load this page</h1>
      <p className="text-xs text-muted-foreground mb-4">
        Something went wrong on our side. Please try again.
      </p>
      <Button
        variant="outline"
        size="sm"
        className="rounded-[10px]"
        onClick={() => retry()}
      >
        Try again
      </Button>
    </div>
  );
}
