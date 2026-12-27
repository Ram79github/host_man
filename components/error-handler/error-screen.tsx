"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getErrorPresentation, logAppError } from "@/lib/error-handler/errors";
import { useEffect } from "react";

interface ErrorScreenProps {
  error: unknown;
  retry: () => void;
}

export default function ErrorScreen({ error, retry }: ErrorScreenProps) {
  const { title, message } = getErrorPresentation(error);
  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : undefined;

  useEffect(() => {
    logAppError(error, digest);
  }, [error, digest]);

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle aria-hidden="true" className="size-7" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
        {message}
      </p>
      {digest && (
        <p className="mt-3 text-xs text-muted-foreground">
          Reference: <span className="font-mono">{digest}</span>
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={retry}>
          <RefreshCw aria-hidden="true" />
          Try again
        </Button>
        <Button variant="outline" render={<Link href="/" />}>
          Back to workspace
        </Button>
      </div>
    </main>
  );
}
