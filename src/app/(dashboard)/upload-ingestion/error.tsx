"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function UploadIngestionError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[upload-ingestion] route error", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="rounded-lg border border-destructive/30 bg-destructive/[0.06] px-4 py-6">
        <h1 className="text-lg font-semibold text-foreground">This page failed to load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error.message || "An unexpected error occurred while rendering Upload & Ingestion."}
        </p>
        <Button type="button" className="mt-4" variant="outline" onClick={() => reset()}>
          Try again
        </Button>
      </div>
    </div>
  );
}
