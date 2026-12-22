"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusGroup =
  | "status"
  | "questionStatus"
  | "examStatus"
  | "studentStatus"
  | "materialStatus"
  | "reportStatus"
  | "announcementStatus"
  | "submissionStatus"
  | "attemptStatus";

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "outline" | "muted" | "success" | "warning" | "destructive" | "info"> = {
  draft: "muted",
  review: "warning",
  published: "success",
  scheduled: "info",
  live: "success",
  active: "success",
  completed: "info",
  archived: "muted",
  suspended: "destructive",
  invited: "warning",
  open: "warning",
  in_review: "info",
  resolved: "success",
  dismissed: "muted",
  sent: "success",
  failed: "destructive",
  pending: "warning",
  evaluated: "success",
  flagged: "destructive",
  "in-progress": "info",
  submitted: "success",
  expired: "muted",
};

const DOT_COLORS: Record<string, string> = {
  draft: "bg-muted-foreground/60",
  review: "bg-amber-500",
  published: "bg-emerald-500",
  scheduled: "bg-sky-500",
  live: "bg-emerald-500",
  active: "bg-emerald-500",
  completed: "bg-sky-500",
  archived: "bg-muted-foreground/50",
  suspended: "bg-destructive",
  invited: "bg-amber-500",
  open: "bg-amber-500",
  in_review: "bg-sky-500",
  resolved: "bg-emerald-500",
  dismissed: "bg-muted-foreground/50",
  sent: "bg-emerald-500",
  failed: "bg-destructive",
  pending: "bg-amber-500",
  evaluated: "bg-emerald-500",
  flagged: "bg-destructive",
  "in-progress": "bg-sky-500",
  submitted: "bg-emerald-500",
  expired: "bg-muted-foreground/60",
};

export function StatusBadge({
  status,
  group = "status",
  className,
}: {
  status: string;
  group?: StatusGroup;
  className?: string;
}) {
  const t = useTranslations("Admin.enums");
  const key = `${group}.${status}`;
  const label = t.has(key as never)
    ? t(key as never)
    : status.replaceAll("_", " ");

  return (
    <Badge
      variant={STATUS_VARIANTS[status] ?? "outline"}
      className={cn("gap-1.5 capitalize", className)}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", DOT_COLORS[status] ?? "bg-muted-foreground")}
      />
      {label}
    </Badge>
  );
}

export function DifficultyBadge({
  difficulty,
  className,
}: {
  difficulty: "easy" | "medium" | "hard";
  className?: string;
}) {
  const t = useTranslations("Admin.enums.difficulty");
  const variant =
    difficulty === "easy" ? "success" : difficulty === "medium" ? "warning" : "destructive";
  return (
    <Badge variant={variant} className={cn("capitalize", className)}>
      {t(difficulty)}
    </Badge>
  );
}

export function SeverityBadge({
  severity,
  className,
}: {
  severity: "low" | "medium" | "high" | "critical";
  className?: string;
}) {
  const t = useTranslations("Admin.enums.severity");
  const variant =
    severity === "critical"
      ? "destructive"
      : severity === "high"
        ? "destructive"
        : severity === "medium"
          ? "warning"
          : "muted";
  return (
    <Badge variant={variant} className={cn("capitalize", className)}>
      {t(severity)}
    </Badge>
  );
}
