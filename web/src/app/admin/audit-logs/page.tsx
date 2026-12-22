"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ClockIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  LockIcon,
  ScrollTextIcon,
  ShieldAlertIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ActionMenu } from "@/components/admin/ui/action-menu";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { InfoRow } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Pagination } from "@/components/admin/ui/pagination";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { PageSkeleton } from "@/components/admin/ui/states";
import { SeverityBadge } from "@/components/admin/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePagination } from "@/hooks/use-pagination";
import {
  downloadCsv,
  formatDateTime,
  formatNumber,
  getInitials,
} from "@/lib/admin/format";
import { searchText } from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import { ADMIN_NOW } from "@/lib/admin/time";
import type { AuditLog, AuditSeverity } from "@/lib/admin/types";

const PAGE_SIZE = 10;

const AUDIT_ACTION_KEYS = [
  "question.published",
  "question.updated",
  "question.deleted",
  "exam.created",
  "exam.published",
  "exam.duplicated",
  "exam.archived",
  "student.suspended",
  "student.reactivated",
  "material.published",
  "report.resolved",
  "announcement.sent",
  "team.invited",
  "settings.updated",
  "bulk.import",
] as const;

type AuditActionKey = (typeof AUDIT_ACTION_KEYS)[number];

function isAuditAction(value: string): value is AuditActionKey {
  return (AUDIT_ACTION_KEYS as readonly string[]).includes(value);
}

const SEVERITIES: AuditSeverity[] = ["low", "medium", "high", "critical"];

type RangeKey = "all" | "today" | "7" | "30";

const DAY_MS = 86_400_000;

export default function AuditLogsPage() {
  const t = useTranslations("Admin.audit");
  const tCommon = useTranslations("Admin.common");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const { hydrated, auditLogs, settings, team } = useAdminStore();

  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [action, setAction] = useState("all");
  const [actor, setActor] = useState("all");
  const [range, setRange] = useState<RangeKey>("all");
  const [detailId, setDetailId] = useState<string | null>(null);

  const actionLabel = (value: string) =>
    isAuditAction(value) ? tEnums(`auditAction.${value}`) : value;

  const stats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayCutoff = startOfToday.getTime();
    const eventsToday = auditLogs.filter(
      (log) => new Date(log.timestamp).getTime() >= todayCutoff,
    ).length;
    const highSeverity = auditLogs.filter(
      (log) => log.severity === "high" || log.severity === "critical",
    ).length;
    const administrators = new Set(auditLogs.map((log) => log.actorName)).size;
    return { eventsToday, highSeverity, administrators };
  }, [auditLogs]);

  const actions = useMemo(
    () =>
      Array.from(new Set(auditLogs.map((log) => log.action))).sort((a, b) =>
        actionLabel(a).localeCompare(actionLabel(b)),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [auditLogs, tEnums],
  );

  const actors = useMemo(
    () =>
      Array.from(new Set(auditLogs.map((log) => log.actorName))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [auditLogs],
  );

  const filterKey = `${search}|${severity}|${action}|${actor}|${range}`;

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const now = ADMIN_NOW;
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const cutoff =
      range === "today"
        ? startOfToday.getTime()
        : range === "7"
          ? now - 7 * DAY_MS
          : range === "30"
            ? now - 30 * DAY_MS
            : undefined;

    return auditLogs
      .filter((log) => {
        if (severity !== "all" && log.severity !== severity) return false;
        if (action !== "all" && log.action !== action) return false;
        if (actor !== "all" && log.actorName !== actor) return false;
        if (cutoff !== undefined && new Date(log.timestamp).getTime() < cutoff) {
          return false;
        }
        if (query) {
          const haystack = searchText(
            log.id,
            log.actorName,
            log.action,
            actionLabel(log.action),
            log.target,
            log.ip,
            ...Object.values(log.metadata ?? {}),
          );
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, actor, auditLogs, range, search, severity, tEnums]);

  const pagination = usePagination(filtered, PAGE_SIZE, filterKey);

  const activeFilterCount = [
    search.trim(),
    severity !== "all" ? severity : "",
    action !== "all" ? action : "",
    actor !== "all" ? actor : "",
    range !== "all" ? range : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setSeverity("all");
    setAction("all");
    setActor("all");
    setRange("all");
  };

  const detail = detailId
    ? (auditLogs.find((log) => log.id === detailId) ?? null)
    : null;

  const detailActor = detail
    ? team.find(
        (member) =>
          member.id === detail.actorId || member.name === detail.actorName,
      )
    : undefined;

  const copyEventId = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("copied"));
    } catch {
      toast.error(tCommon("error"));
    }
  };

  const handleExport = () => {
    downloadCsv(
      "shunno-audit-logs.csv",
      filtered.map((log) => ({
        event_id: log.id,
        timestamp: log.timestamp,
        actor: log.actorName,
        action: log.action,
        action_label: actionLabel(log.action),
        target: log.target,
        ip_address: log.ip,
        severity: log.severity,
        request_id: log.metadata?.["Request ID"] ?? "",
        user_agent: log.metadata?.["User agent"] ?? "",
      })),
    );
    toast.success(tCommon("exportSuccess"), {
      description: tCommon("exportSuccessHint"),
    });
  };

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const metadataLabels: Record<string, string> = {
    "Request ID": t("requestId"),
    "User agent": t("userAgent"),
  };

  const columns: DataTableColumn<AuditLog>[] = [
    {
      id: "time",
      header: t("tableTime"),
      sortable: true,
      sortValue: (row) => new Date(row.timestamp).getTime(),
      className: "min-w-[140px]",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="text-[11px] font-medium whitespace-nowrap">
            {formatDateTime(row.timestamp, locale)}
          </p>
          <p className="font-mono text-[10px] text-muted-foreground">
            {row.id}
          </p>
        </div>
      ),
    },
    {
      id: "actor",
      header: t("tableActor"),
      sortable: true,
      sortValue: (row) => row.actorName,
      className: "min-w-[150px]",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary"
          >
            {getInitials(row.actorName)}
          </span>
          <span className="truncate text-xs font-medium">
            {row.actorName || t("system")}
          </span>
        </div>
      ),
    },
    {
      id: "action",
      header: t("tableAction"),
      sortable: true,
      sortValue: (row) => actionLabel(row.action),
      className: "min-w-[150px]",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="text-xs font-medium">{actionLabel(row.action)}</p>
          <p className="font-mono text-[10px] text-muted-foreground">
            {row.action}
          </p>
        </div>
      ),
    },
    {
      id: "target",
      header: t("tableTarget"),
      className: "min-w-[200px] max-w-[300px]",
      cell: (row) => (
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {row.target}
        </p>
      ),
    },
    {
      id: "ip",
      header: t("tableIp"),
      sortable: true,
      sortValue: (row) => row.ip,
      cell: (row) => (
        <span className="font-mono text-[11px] text-muted-foreground">
          {row.ip}
        </span>
      ),
    },
    {
      id: "severity",
      header: t("tableSeverity"),
      sortable: true,
      sortValue: (row) => SEVERITIES.indexOf(row.severity),
      cell: (row) => <SeverityBadge severity={row.severity} />,
    },
    {
      id: "actions",
      header: t("tableActions"),
      align: "right",
      headerClassName: "w-12",
      cell: (row) => (
        <ActionMenu
          label={tCommon("moreActions")}
          items={[
            {
              label: t("details"),
              icon: EyeIcon,
              onSelect: () => setDetailId(row.id),
            },
            {
              label: t("copyId"),
              icon: CopyIcon,
              onSelect: () => void copyEventId(row.id),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1.5"
            onClick={handleExport}
            disabled={filtered.length === 0}
          >
            <DownloadIcon aria-hidden="true" />
            {t("export")}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("eventsToday")}
          value={formatNumber(stats.eventsToday, locale)}
          icon={ClockIcon}
          accent="primary"
        />
        <StatCard
          label={t("highSeverity")}
          value={formatNumber(stats.highSeverity, locale)}
          hint={t("securityNote")}
          icon={ShieldAlertIcon}
          accent="amber"
        />
        <StatCard
          label={t("administrators")}
          value={formatNumber(stats.administrators, locale)}
          icon={UsersIcon}
          accent="sky"
        />
        <StatCard
          label={t("retention")}
          value={t("retentionValue", {
            count: formatNumber(settings.auditRetention, locale),
          })}
          hint={t("retentionHint")}
          icon={ScrollTextIcon}
          accent="violet"
        />
      </div>

      <FilterBar
        actions={
          activeFilterCount > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5"
              onClick={clearFilters}
            >
              <XIcon aria-hidden="true" />
              {tCommon("clearSelection")}
              <span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary tabular-nums">
                {activeFilterCount}
              </span>
            </Button>
          ) : undefined
        }
      >
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("searchPlaceholder")}
          className="sm:w-64"
        />
        <FilterSelect
          value={severity}
          onChange={setSeverity}
          options={[
            { value: "all", label: tCommon("allSeverities") },
            ...SEVERITIES.map((value) => ({
              value,
              label: tEnums(`severity.${value}`),
            })),
          ]}
          ariaLabel={t("filterSeverity")}
          className="w-full sm:w-36"
        />
        <FilterSelect
          value={action}
          onChange={setAction}
          options={[
            { value: "all", label: t("allActions") },
            ...actions.map((value) => ({
              value,
              label: actionLabel(value),
            })),
          ]}
          ariaLabel={t("filterAction")}
          className="w-full sm:w-44"
        />
        <FilterSelect
          value={actor}
          onChange={setActor}
          options={[
            { value: "all", label: t("allActors") },
            ...actors.map((value) => ({ value, label: value })),
          ]}
          ariaLabel={t("filterActor")}
          className="w-full sm:w-40"
        />
        <FilterSelect
          value={range}
          onChange={(value) => setRange(value as RangeKey)}
          options={[
            { value: "all", label: tCommon("all") },
            { value: "today", label: t("rangeToday") },
            { value: "7", label: t("range7") },
            { value: "30", label: t("range30") },
          ]}
          ariaLabel={t("dateRange")}
          className="w-full sm:w-36"
        />
      </FilterBar>

      <Panel
        flush
        title={t("showingCount", {
          count: formatNumber(filtered.length, locale),
        })}
        action={
          <Badge variant="outline" className="gap-1">
            <LockIcon aria-hidden="true" className="size-3" />
            {t("immutable")}
          </Badge>
        }
      >
        <DataTable
          columns={columns}
          rows={pagination.pageItems}
          getRowId={(row) => row.id}
          caption={t("title")}
          initialSort={{ id: "time", direction: "desc" }}
          emptyTitle={
            activeFilterCount > 0 ? t("noLogsFiltered") : t("noLogs")
          }
          emptyDescription={
            activeFilterCount > 0 ? t("noLogsFilteredHint") : t("noLogsHint")
          }
          emptyAction={
            activeFilterCount > 0 ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                {tCommon("clearSelection")}
              </Button>
            ) : undefined
          }
        />
        {filtered.length > 0 ? (
          <Pagination
            page={pagination.page}
            pageCount={pagination.pageCount}
            total={pagination.total}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
          />
        ) : null}
      </Panel>

      <div className="space-y-1.5 rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
        <p>{t("auditNote")}</p>
        <p>{t("retentionNote")}</p>
      </div>

      <Dialog
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) setDetailId(null);
        }}
      >
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("detailTitle")}</DialogTitle>
            <DialogDescription>{t("detailDesc")}</DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={detail.severity} />
                <Badge variant="outline">{actionLabel(detail.action)}</Badge>
                <Badge variant="muted" className="gap-1">
                  <LockIcon aria-hidden="true" className="size-3" />
                  {t("immutable")}
                </Badge>
                <code className="ms-auto rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {detail.id}
                </code>
              </div>

              <dl className="rounded-xl border border-border/70 px-3.5 py-1">
                <InfoRow label={t("eventId")}>
                  <span className="flex items-center gap-1.5">
                    <span className="font-mono text-xs">{detail.id}</span>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={t("copyId")}
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => void copyEventId(detail.id)}
                    >
                      <CopyIcon aria-hidden="true" />
                    </Button>
                  </span>
                </InfoRow>
                <InfoRow label={t("timestamp")}>
                  <span className="text-xs">
                    {formatDateTime(detail.timestamp, locale)}
                  </span>
                </InfoRow>
                <InfoRow label={t("actor")}>
                  <span className="flex flex-wrap items-center justify-end gap-2 text-xs">
                    {detail.actorName || t("system")}
                    {detailActor ? (
                      <Link
                        href="/admin/team"
                        className="text-[11px] font-medium text-primary outline-none hover:underline focus-visible:underline"
                      >
                        {t("viewActor")}
                      </Link>
                    ) : null}
                  </span>
                </InfoRow>
                <InfoRow label={t("action")}>
                  <span className="flex flex-col items-end gap-0.5">
                    <span className="text-xs">{actionLabel(detail.action)}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {detail.action}
                    </span>
                  </span>
                </InfoRow>
                <InfoRow label={t("target")}>
                  <span className="text-right text-xs">{detail.target}</span>
                </InfoRow>
                <InfoRow label={t("ipAddress")}>
                  <span className="font-mono text-xs">{detail.ip}</span>
                </InfoRow>
                <InfoRow label={t("severity")}>
                  <SeverityBadge severity={detail.severity} />
                </InfoRow>
              </dl>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {t("metadata")}
                </h3>
                {detail.metadata &&
                Object.keys(detail.metadata).length > 0 ? (
                  <dl className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-1">
                    {Object.entries(detail.metadata).map(([key, value]) => (
                      <InfoRow
                        key={key}
                        label={metadataLabels[key] ?? key}
                      >
                        <span className="font-mono text-[11px] break-all">
                          {value}
                        </span>
                      </InfoRow>
                    ))}
                  </dl>
                ) : (
                  <p className="rounded-xl border border-dashed border-border/70 px-3.5 py-3 text-xs text-muted-foreground">
                    {t("noMetadata")}
                  </p>
                )}
              </div>

              <p className="rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                {t("auditNote")}
              </p>
            </div>
          ) : null}
          <DialogFooter>
            {detail ? (
              <Button
                variant="outline"
                className="gap-1.5"
                onClick={() => void copyEventId(detail.id)}
              >
                <CopyIcon aria-hidden="true" />
                {t("copyId")}
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => setDetailId(null)}>
              {tActions("close")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
