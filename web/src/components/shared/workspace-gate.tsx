"use client";

import { AlertTriangleIcon, LoaderCircleIcon, RefreshCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WorkspaceLoadingScreen({ label }: { label: string }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-background px-6 text-center">
      <LoaderCircleIcon
        aria-hidden="true"
        className="size-7 animate-spin text-primary"
      />
      <p role="status" className="text-sm text-muted-foreground">
        {label}
      </p>
    </div>
  );
}

export function WorkspaceErrorScreen({
  title,
  description,
  retryLabel,
  onRetry,
}: {
  title: string;
  description: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <div
        role="alert"
        className="w-full max-w-md rounded-2xl border border-border/70 bg-card p-8 text-center shadow-sm"
      >
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertTriangleIcon aria-hidden="true" className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
        <Button type="button" className="mt-6" onClick={onRetry}>
          <RefreshCwIcon aria-hidden="true" className="size-4" />
          {retryLabel}
        </Button>
      </div>
    </div>
  );
}
