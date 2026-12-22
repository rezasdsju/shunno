"use client";

import type { LucideIcon } from "lucide-react";
import { ArrowDownRightIcon, ArrowUpRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sparkline } from "@/components/admin/ui/charts";

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  delta?: number;
  icon: LucideIcon;
  accent?: "primary" | "emerald" | "amber" | "sky" | "violet";
  trend?: number[];
  className?: string;
};

const ACCENTS = {
  primary: {
    icon: "bg-primary/10 text-primary ring-primary/15",
    spark: "text-primary",
  },
  emerald: {
    icon: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/15 dark:text-emerald-300",
    spark: "text-emerald-500",
  },
  amber: {
    icon: "bg-amber-500/10 text-amber-600 ring-amber-500/15 dark:text-amber-300",
    spark: "text-amber-500",
  },
  sky: {
    icon: "bg-sky-500/10 text-sky-600 ring-sky-500/15 dark:text-sky-300",
    spark: "text-sky-500",
  },
  violet: {
    icon: "bg-violet-500/10 text-violet-600 ring-violet-500/15 dark:text-violet-300",
    spark: "text-violet-500",
  },
} as const;

export function StatCard({
  label,
  value,
  hint,
  delta,
  icon: Icon,
  accent = "primary",
  trend,
  className,
}: StatCardProps) {
  const accentClasses = ACCENTS[accent];
  const positive = (delta ?? 0) >= 0;

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border border-border/70 bg-card p-4 shadow-sm transition-colors hover:border-primary/25",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-xs font-medium text-muted-foreground">
            {label}
          </p>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {value}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
            accentClasses.icon,
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          {delta !== undefined ? (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 text-xs font-semibold",
                positive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive",
              )}
            >
              {positive ? (
                <ArrowUpRightIcon aria-hidden="true" className="size-3.5" />
              ) : (
                <ArrowDownRightIcon aria-hidden="true" className="size-3.5" />
              )}
              {Math.abs(delta)}%
            </span>
          ) : null}
          {hint ? (
            <p className="truncate text-[11px] text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        {trend && trend.length > 1 ? (
          <Sparkline
            data={trend}
            className={cn("h-8 w-20 shrink-0", accentClasses.spark)}
          />
        ) : null}
      </div>
    </div>
  );
}
