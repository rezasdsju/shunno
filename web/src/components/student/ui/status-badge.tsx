import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatusTone =
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

const TONES: Record<StatusTone, string> = {
  primary: "bg-primary/10 text-primary ring-primary/15",
  success: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/15 dark:text-emerald-300",
  warning: "bg-amber-500/10 text-amber-700 ring-amber-500/15 dark:text-amber-300",
  danger: "bg-destructive/10 text-destructive ring-destructive/15",
  info: "bg-sky-500/10 text-sky-700 ring-sky-500/15 dark:text-sky-300",
  neutral: "bg-muted text-muted-foreground ring-border",
};

type StatusBadgeProps = {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
};

export function StatusBadge({
  tone = "neutral",
  children,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}