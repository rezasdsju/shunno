"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ActivityIcon,
  ArchiveIcon,
  CircleCheckIcon,
  ClipboardCheckIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  RadioIcon,
  ShieldAlertIcon,
  Trash2Icon,
  TrendingUpIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ActionMenu } from "@/components/admin/ui/action-menu";
import { DonutChart } from "@/components/admin/ui/charts";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Pagination } from "@/components/admin/ui/pagination";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { PageSkeleton } from "@/components/admin/ui/states";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { usePagination } from "@/hooks/use-pagination";
import {
  downloadCsv,
  formatDateTime,
  formatNumber,
  formatPercent,
  localized,
} from "@/lib/admin/format";
import { searchText } from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import { addDaysISO } from "@/lib/admin/time";
import type { Exam } from "@/lib/admin/types";

const PAGE_SIZE = 8;

export default function ExamsPage() {
  const t = useTranslations("Admin.exams");
  const tCommon = useTranslations("Admin.common");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const {
    hydrated,
    exams,
    academicNodes,
    deleteExam,
    duplicateExam,
    setExamStatus,
  } = useAdminStore();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [levelId, setLevelId] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);

  const levels = useMemo(
    () => academicNodes.filter((node) => node.kind === "level"),
    [academicNodes],
  );

  const filterKey = `${search}|${status}|${type}|${levelId}`;

  const counts = useMemo(
    () => ({
      live: exams.filter((exam) => exam.status === "live").length,
      scheduled: exams.filter((exam) => exam.status === "scheduled").length,
      completed: exams.filter((exam) => exam.status === "completed").length,
    }),
    [exams],
  );

  const scored = useMemo(
    () => exams.filter((exam) => exam.submitted > 0),
    [exams],
  );
  const avgPassRate =
    scored.length > 0
      ? Math.round(
          scored.reduce((sum, exam) => sum + exam.passRate, 0) / scored.length,
        )
      : 0;

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return exams
      .filter((exam) => {
        if (status !== "all" && exam.status !== status) return false;
        if (type !== "all" && exam.type !== type) return false;
        if (levelId !== "all" && exam.levelId !== levelId) return false;
        if (
          query &&
          !searchText(
            exam.title.en,
            exam.title.bn,
            exam.id,
            tEnums(`examType.${exam.type}`),
          ).includes(query)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [exams, levelId, search, status, tEnums, type]);

  const pagination = usePagination(filtered, PAGE_SIZE, filterKey);

  const activeFilterCount = [
    search.trim(),
    status !== "all" ? status : "",
    type !== "all" ? type : "",
    levelId !== "all" ? levelId : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setType("all");
    setLevelId("all");
  };

  const statusSegments = useMemo(() => {
    const palette: Record<string, string> = {
      draft: "#94a3b8",
      scheduled: "#0ea5e9",
      live: "#10b981",
      completed: "#8b5cf6",
      archived: "#cbd5e1",
    };
    const order = ["live", "scheduled", "draft", "completed", "archived"] as const;
    return order.map((key) => ({
      label: tEnums(`examStatus.${key}`),
      value: exams.filter((exam) => exam.status === key).length,
      color: palette[key] ?? "#94a3b8",
    }));
  }, [exams, tEnums]);

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const handleExport = () => {
    downloadCsv(
      "shunno-exams.csv",
      filtered.map((exam) => ({
        id: exam.id,
        title_en: exam.title.en,
        title_bn: exam.title.bn,
        type: exam.type,
        status: exam.status,
        level: localized(
          academicNodes.find((node) => node.id === exam.levelId)?.name,
          locale,
        ),
        questions: exam.questionIds.length,
        total_marks: exam.totalMarks,
        duration_minutes: exam.durationMinutes,
        participants: exam.participants,
        submitted: exam.submitted,
        avg_score: exam.avgScore,
        pass_rate: exam.passRate,
        start: exam.availability?.start ?? "",
        end: exam.availability?.end ?? "",
      })),
    );
    toast.success(tCommon("exportSuccess"), {
      description: tCommon("exportSuccessHint"),
    });
  };

  const columns: DataTableColumn<Exam>[] = [
    {
      id: "exam",
      header: t("tableExam"),
      sortable: true,
      sortValue: (row) => row.title.en,
      className: "min-w-[220px] max-w-[320px]",
      cell: (row) => (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/exams/${row.id}`}
              className="line-clamp-1 text-sm font-medium outline-none hover:text-primary focus-visible:underline"
            >
              {localized(row.title, locale)}
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">
              {row.id}
            </span>
            <span>{tEnums(`examType.${row.type}`)}</span>
            <span>·</span>
            <span>
              {row.selectionMode === "auto"
                ? t("typeAuto")
                : t("typeManual")}
            </span>
          </div>
        </div>
      ),
    },
    {
      id: "schedule",
      header: t("tableSchedule"),
      sortable: true,
      sortValue: (row) =>
        row.availability ? new Date(row.availability.start).getTime() : 0,
      className: "min-w-[190px]",
      cell: (row) =>
        row.availability ? (
          <div className="space-y-0.5 text-[11px]">
            <p className="whitespace-nowrap">
              <span className="text-muted-foreground">{t("starts")}: </span>
              {formatDateTime(row.availability.start, locale)}
            </p>
            <p className="whitespace-nowrap">
              <span className="text-muted-foreground">{t("ends")}: </span>
              {formatDateTime(row.availability.end, locale)}
            </p>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            {t("alwaysAvailable")}
          </span>
        ),
    },
    {
      id: "questions",
      header: t("tableQuestions"),
      sortable: true,
      sortValue: (row) => row.questionIds.length,
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium">
            {t("questionCount", { count: row.questionIds.length })}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t("totalMarks", { count: row.totalMarks })} ·{" "}
            {t("durationMinutes", { count: row.durationMinutes })}
          </p>
        </div>
      ),
    },
    {
      id: "duration",
      header: t("tableDuration"),
      sortable: true,
      sortValue: (row) => row.durationMinutes,
      cell: (row) => (
        <span className="text-xs tabular-nums">
          {t("durationMinutes", { count: row.durationMinutes })}
        </span>
      ),
    },
    {
      id: "participation",
      header: t("tableParticipation"),
      sortable: true,
      sortValue: (row) => row.participants,
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium tabular-nums">
            {formatNumber(row.participants, locale)}
          </p>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {t("submitted", { submitted: formatNumber(row.submitted, locale) })}
          </p>
        </div>
      ),
    },
    {
      id: "performance",
      header: t("tablePerformance"),
      sortable: true,
      sortValue: (row) => row.passRate,
      cell: (row) =>
        row.submitted > 0 ? (
          <div className="space-y-0.5 text-xs">
            <p className="font-medium tabular-nums">
              {t("avgScore", { score: formatNumber(row.avgScore, locale) })}
            </p>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {t("passRate", { rate: formatNumber(row.passRate, locale) })}
            </p>
            {row.suspicious > 0 ? (
              <p className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                <ShieldAlertIcon aria-hidden="true" className="size-3" />
                {t("suspicious", { count: row.suspicious })}
              </p>
            ) : null}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: "status",
      header: t("tableStatus"),
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => <StatusBadge status={row.status} group="examStatus" />,
    },
    {
      id: "actions",
      header: t("tableActions"),
      align: "right",
      headerClassName: "w-12",
      cell: (row) => (
        <ActionMenu
          label={t("moreActions")}
          items={[
            {
              label: t("viewDetails"),
              icon: EyeIcon,
              href: `/admin/exams/${row.id}`,
            },
            {
              label: t("monitor"),
              icon: ActivityIcon,
              href: `/admin/exams/${row.id}?tab=monitoring`,
            },
            {
              label: t("edit"),
              icon: PencilIcon,
              href: `/admin/exams/${row.id}/edit`,
            },
            {
              label: t("duplicate"),
              icon: CopyIcon,
              onSelect: () => {
                duplicateExam(row.id);
                toast.success(t("duplicateSuccess"), {
                  description: t("duplicateSuccessHint"),
                });
              },
            },
            ...(row.status === "draft" || row.status === "scheduled"
              ? [
                  {
                    label: t("publish"),
                    icon: CircleCheckIcon,
                    onSelect: () => {
                      setExamStatus(row.id, "live");
                      toast.success(t("publishSuccess"), {
                        description: t("publishSuccessHint"),
                      });
                    },
                  },
                ]
              : []),
            ...(row.status !== "archived"
              ? [
                  {
                    label: t("archive"),
                    icon: ArchiveIcon,
                    onSelect: () => {
                      setExamStatus(row.id, "archived");
                      toast.success(t("archiveSuccess"));
                    },
                  },
                ]
              : []),
            {
              label: t("delete"),
              icon: Trash2Icon,
              variant: "destructive" as const,
              separatorBefore: true,
              onSelect: () => setDeleteTarget(row),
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
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={handleExport}
            >
              <DownloadIcon aria-hidden="true" />
              {t("export")}
            </Button>
            <Link
              href="/admin/exams/new"
              className={buttonVariants({ size: "sm", className: "h-9 gap-1.5" })}
            >
              <PlusIcon aria-hidden="true" />
              {t("new")}
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("liveNow")}
          value={formatNumber(counts.live, locale)}
          hint={t("liveHint")}
          icon={RadioIcon}
          accent="emerald"
        />
        <StatCard
          label={t("scheduled")}
          value={formatNumber(counts.scheduled, locale)}
          hint={t("scheduledFor", {
            date: formatDateTime(
              new Date(addDaysISO(1)).toISOString(),
              locale,
            ),
          })}
          icon={ClipboardCheckIcon}
          accent="sky"
        />
        <StatCard
          label={t("completed")}
          value={formatNumber(counts.completed, locale)}
          hint={t("totalExams") + ": " + formatNumber(exams.length, locale)}
          icon={CircleCheckIcon}
          accent="violet"
        />
        <StatCard
          label={t("avgPassRate")}
          value={formatPercent(avgPassRate, locale)}
          hint={t("statusOverview")}
          icon={TrendingUpIcon}
          accent="amber"
          trend={scored.slice(0, 8).map((exam) => exam.passRate)}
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
              {t("emptyFilterCta")}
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
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: tCommon("allStatuses") },
            { value: "live", label: tEnums("examStatus.live") },
            { value: "scheduled", label: tEnums("examStatus.scheduled") },
            { value: "draft", label: tEnums("examStatus.draft") },
            { value: "completed", label: tEnums("examStatus.completed") },
            { value: "archived", label: tEnums("examStatus.archived") },
          ]}
          ariaLabel={t("filterStatus")}
          className="w-full sm:w-36"
        />
        <FilterSelect
          value={type}
          onChange={setType}
          options={[
            { value: "all", label: tCommon("allTypes") },
            { value: "academic", label: t("typeAcademic") },
            { value: "admission", label: t("typeAdmission") },
            { value: "job", label: t("typeJob") },
            { value: "bcs", label: t("typeBcs") },
          ]}
          ariaLabel={t("filterType")}
          className="w-full sm:w-44"
        />
        <FilterSelect
          value={levelId}
          onChange={setLevelId}
          options={[
            { value: "all", label: tCommon("allLevels") },
            ...levels.map((node) => ({
              value: node.id,
              label: localized(node.name, locale),
            })),
          ]}
          ariaLabel={t("filterLevel")}
          className="w-full sm:w-48"
        />
      </FilterBar>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Panel flush>
          <DataTable
            columns={columns}
            rows={pagination.pageItems}
            getRowId={(row) => row.id}
            caption={t("title")}
            initialSort={{ id: "exam", direction: "asc" }}
            emptyTitle={
              activeFilterCount > 0 ? t("noExamsFiltered") : t("noExams")
            }
            emptyDescription={
              activeFilterCount > 0 ? t("noExamsFilteredHint") : t("noExamsHint")
            }
            emptyAction={
              activeFilterCount > 0 ? (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  {t("emptyFilterCta")}
                </Button>
              ) : (
                <Link
                  href="/admin/exams/new"
                  className={buttonVariants({ size: "sm", className: "gap-1.5" })}
                >
                  <PlusIcon aria-hidden="true" />
                  {t("createNew")}
                </Link>
              )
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

        <div className="space-y-4">
          <Panel title={t("statusOverview")} description={t("statusOverviewDesc")}>
            <DonutChart
              ariaLabel={t("statusOverview")}
              centerValue={formatNumber(exams.length, locale)}
              centerLabel={t("allLabel")}
              segments={statusSegments}
            />
          </Panel>
          <Panel>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">
                  {t("totalExams")}
                </span>
                <span className="font-semibold tabular-nums">
                  {formatNumber(exams.length, locale)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{t("liveNow")}</span>
                <span className="font-semibold tabular-nums">
                  {formatNumber(counts.live, locale)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{t("scheduled")}</span>
                <span className="font-semibold tabular-nums">
                  {formatNumber(counts.scheduled, locale)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{t("completed")}</span>
                <span className="font-semibold tabular-nums">
                  {formatNumber(counts.completed, locale)}
                </span>
              </div>
            </div>
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("deleteTitle")}
        description={t("deleteDesc")}
        confirmLabel={tActions("delete")}
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteExam(deleteTarget.id);
          setDeleteTarget(null);
          toast.success(t("deleteSuccess"));
        }}
      />
    </div>
  );
}
