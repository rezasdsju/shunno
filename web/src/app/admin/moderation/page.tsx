"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  CheckCircle2Icon,
  ClockIcon,
  ExternalLinkIcon,
  EyeIcon,
  FlagIcon,
  InfoIcon,
  RotateCcwIcon,
  ShieldAlertIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { PageSkeleton } from "@/components/admin/ui/states";
import {
  DifficultyBadge,
  SeverityBadge,
  StatusBadge,
} from "@/components/admin/ui/status-badge";
import { TabList } from "@/components/admin/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  formatDateTime,
  formatNumber,
  localized,
} from "@/lib/admin/format";
import {
  getReportTarget,
  nodeName,
  searchText,
} from "@/lib/admin/selectors";
import { useAdminActor } from "@/lib/admin/use-admin-actor";
import { useAdminStore } from "@/lib/admin/store";
import { ADMIN_NOW } from "@/lib/admin/time";
import type {
  AcademicNode,
  Material,
  ModerationReport,
  Question,
} from "@/lib/admin/types";
import { cn } from "@/lib/utils";

type ModerationTab = "reports" | "approvals";
type Decision = "resolved" | "dismissed";

export default function ModerationPage() {
  const t = useTranslations("Admin.moderation");
  const tCommon = useTranslations("Admin.common");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const {
    hydrated,
    reports,
    questions,
    materials,
    academicNodes,
    setReportStatus,
    setQuestionStatus,
  } = useAdminStore();

  const [tab, setTab] = useState<ModerationTab>("reports");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [targetType, setTargetType] = useState("all");
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);

  const reviewQueue = useMemo(
    () => questions.filter((question) => question.status === "review"),
    [questions],
  );

  const stats = useMemo(() => {
    const open = reports.filter((report) => report.status === "open").length;
    const high = reports.filter(
      (report) =>
        (report.severity === "high" || report.severity === "critical") &&
        (report.status === "open" || report.status === "in_review"),
    ).length;
    const weekAgo = ADMIN_NOW - 7 * 86_400_000;
    const resolvedWeek = reports.filter(
      (report) =>
        report.status === "resolved" &&
        new Date(report.updatedAt).getTime() >= weekAgo,
    ).length;
    const decided = reports.filter(
      (report) =>
        report.status === "resolved" || report.status === "dismissed",
    );
    const avgHours =
      decided.length > 0
        ? decided.reduce((sum, report) => {
            const diff =
              new Date(report.updatedAt).getTime() -
              new Date(report.createdAt).getTime();
            return sum + Math.max(diff, 0) / 3_600_000;
          }, 0) / decided.length
        : 0;
    return { open, high, resolvedWeek, avgHours };
  }, [reports]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return reports
      .filter((report) => {
        if (status !== "all" && report.status !== status) return false;
        if (severity !== "all" && report.severity !== severity) return false;
        if (targetType !== "all" && report.targetType !== targetType) {
          return false;
        }
        if (query) {
          const target = getReportTarget(report, questions, materials);
          const targetText =
            target && "prompt" in target
              ? searchText(target.code, target.prompt.en, target.prompt.bn)
              : target
                ? searchText(target.title.en, target.title.bn, target.fileName)
                : "";
          const haystack = searchText(
            report.id,
            report.reason,
            report.details,
            report.reporter,
            targetText,
          );
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [materials, questions, reports, search, severity, status, targetType]);

  const activeFilterCount = [
    search.trim(),
    status !== "all" ? status : "",
    severity !== "all" ? severity : "",
    targetType !== "all" ? targetType : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setSeverity("all");
    setTargetType("all");
  };

  const activeReport = reviewId
    ? reports.find((report) => report.id === reviewId)
    : undefined;

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const handleApprove = (question: Question) => {
    setQuestionStatus([question.id], "published");
    toast.success(t("approveSuccess"), {
      description: `${question.code} · ${question.prompt.en}`,
    });
  };

  const handleReject = (question: Question) => {
    setQuestionStatus([question.id], "draft");
    toast.success(t("rejectSuccess"), {
      description: `${question.code} · ${question.prompt.en}`,
    });
  };

  const reportColumns: DataTableColumn<ModerationReport>[] = [
    {
      id: "report",
      header: t("tableReport"),
      sortable: true,
      sortValue: (row) => row.id,
      className: "min-w-[180px]",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-mono text-[11px] font-medium">{row.id}</p>
          <p className="text-xs font-medium">{row.reason}</p>
          <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
            {row.details}
          </p>
        </div>
      ),
    },
    {
      id: "target",
      header: t("tableTarget"),
      sortable: true,
      sortValue: (row) => row.targetId,
      className: "min-w-[200px] max-w-[280px]",
      cell: (row) => {
        const target = getReportTarget(row, questions, materials);
        return (
          <div className="space-y-1">
            <Badge variant="outline">
              {tEnums(`reportTarget.${row.targetType}`)}
            </Badge>
            {target ? (
              <p className="line-clamp-2 text-xs text-muted-foreground">
                {"code" in target ? (
                  <span className="mr-1 font-mono text-[10px]">
                    {target.code}
                  </span>
                ) : null}
                {localized(
                  "prompt" in target ? target.prompt : target.title,
                  locale,
                )}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                {t("unknownTarget")}
              </p>
            )}
          </div>
        );
      },
    },
    {
      id: "reporter",
      header: t("tableReporter"),
      sortable: true,
      sortValue: (row) => row.reporter,
      cell: (row) => <span className="text-xs">{row.reporter}</span>,
    },
    {
      id: "severity",
      header: t("tableSeverity"),
      sortable: true,
      sortValue: (row) => row.severity,
      cell: (row) => <SeverityBadge severity={row.severity} />,
    },
    {
      id: "status",
      header: t("tableStatus"),
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => <StatusBadge status={row.status} group="reportStatus" />,
    },
    {
      id: "created",
      header: t("tableCreated"),
      sortable: true,
      sortValue: (row) => new Date(row.createdAt).getTime(),
      className: "min-w-[130px]",
      cell: (row) => (
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">
          {formatDateTime(row.createdAt, locale)}
        </span>
      ),
    },
    {
      id: "actions",
      header: t("tableActions"),
      align: "right",
      headerClassName: "w-32",
      cell: (row) => (
        <Button
          variant={
            row.status === "open" || row.status === "in_review"
              ? "default"
              : "outline"
          }
          size="xs"
          className="h-7 gap-1.5"
          onClick={() => setReviewId(row.id)}
        >
          <EyeIcon aria-hidden="true" />
          {t("review")}
        </Button>
      ),
    },
  ];

  const approvalColumns: DataTableColumn<Question>[] = [
    {
      id: "question",
      header: t("approvalQueue"),
      sortable: true,
      sortValue: (row) => row.code,
      className: "min-w-[260px] max-w-[400px]",
      cell: (row) => (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {row.code}
            </span>
            <StatusBadge status={row.status} group="questionStatus" />
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed font-medium">
            {localized(row.prompt, locale)}
          </p>
        </div>
      ),
    },
    {
      id: "type",
      header: t("type"),
      sortable: true,
      sortValue: (row) => row.type,
      cell: (row) => (
        <span className="text-xs">{tEnums(`questionType.${row.type}`)}</span>
      ),
    },
    {
      id: "difficulty",
      header: t("difficulty"),
      sortable: true,
      sortValue: (row) => row.difficulty,
      cell: (row) => <DifficultyBadge difficulty={row.difficulty} />,
    },
    {
      id: "subject",
      header: t("subject"),
      sortable: true,
      sortValue: (row) => row.subjectId,
      className: "min-w-[140px]",
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium">
            {nodeName(academicNodes, row.subjectId, locale)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t("marks")}: {formatNumber(row.marks, locale)}
          </p>
        </div>
      ),
    },
    {
      id: "author",
      header: t("submittedBy"),
      sortable: true,
      sortValue: (row) => row.author,
      cell: (row) => <span className="text-xs">{row.author}</span>,
    },
    {
      id: "actions",
      header: t("status"),
      align: "right",
      headerClassName: "w-[220px]",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("sourceContent")}
            onClick={() => setPreviewQuestion(row)}
          >
            <EyeIcon aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="xs"
            className="h-7 gap-1.5"
            onClick={() => handleReject(row)}
          >
            <RotateCcwIcon aria-hidden="true" />
            {t("reject")}
          </Button>
          <Button
            size="xs"
            className="h-7 gap-1.5"
            onClick={() => handleApprove(row)}
          >
            <CheckCircle2Icon aria-hidden="true" />
            {t("approve")}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("openReports")}
          value={formatNumber(stats.open, locale)}
          hint={t("openReportsHint")}
          icon={FlagIcon}
          accent="primary"
        />
        <StatCard
          label={t("highSeverity")}
          value={formatNumber(stats.high, locale)}
          hint={t("highSeverityHint")}
          icon={ShieldAlertIcon}
          accent="amber"
        />
        <StatCard
          label={t("resolvedWeek")}
          value={formatNumber(stats.resolvedWeek, locale)}
          hint={t("resolvedWeekHint")}
          icon={CheckCircle2Icon}
          accent="emerald"
        />
        <StatCard
          label={t("avgResolution")}
          value={t("hoursUnit", {
            count: formatNumber(stats.avgHours, locale),
          })}
          hint={t("avgResolutionHint")}
          icon={ClockIcon}
          accent="sky"
        />
      </div>

      <TabList
        value={tab}
        onChange={(value) => setTab(value as ModerationTab)}
        items={[
          {
            id: "reports",
            label: t("reportsTab"),
            count: reports.length,
          },
          {
            id: "approvals",
            label: t("approvalsTab"),
            count: reviewQueue.length,
          },
        ]}
      />

      {tab === "reports" ? (
        <>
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
              value={status}
              onChange={setStatus}
              options={[
                { value: "all", label: t("filterAll") },
                { value: "open", label: tEnums("reportStatus.open") },
                { value: "in_review", label: tEnums("reportStatus.in_review") },
                { value: "resolved", label: tEnums("reportStatus.resolved") },
                { value: "dismissed", label: tEnums("reportStatus.dismissed") },
              ]}
              ariaLabel={t("filterStatus")}
              className="w-full sm:w-36"
            />
            <FilterSelect
              value={severity}
              onChange={setSeverity}
              options={[
                { value: "all", label: tCommon("allSeverities") },
                { value: "critical", label: tEnums("severity.critical") },
                { value: "high", label: tEnums("severity.high") },
                { value: "medium", label: tEnums("severity.medium") },
                { value: "low", label: tEnums("severity.low") },
              ]}
              ariaLabel={t("filterSeverity")}
              className="w-full sm:w-32"
            />
            <FilterSelect
              value={targetType}
              onChange={setTargetType}
              options={[
                { value: "all", label: tCommon("allTypes") },
                { value: "question", label: tEnums("reportTarget.question") },
                { value: "answer", label: tEnums("reportTarget.answer") },
                { value: "material", label: tEnums("reportTarget.material") },
              ]}
              ariaLabel={t("filterType")}
              className="w-full sm:w-36"
            />
          </FilterBar>

          <Panel flush>
            <DataTable
              columns={reportColumns}
              rows={filteredReports}
              getRowId={(row) => row.id}
              caption={t("reportsTab")}
              initialSort={{ id: "created", direction: "desc" }}
              emptyTitle={
                activeFilterCount > 0 ? t("noReportsFiltered") : t("noReports")
              }
              emptyDescription={
                activeFilterCount > 0
                  ? t("noReportsFilteredHint")
                  : t("noReportsHint")
              }
              emptyAction={
                activeFilterCount > 0 ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    {tCommon("clearSelection")}
                  </Button>
                ) : undefined
              }
            />
          </Panel>
        </>
      ) : null}

      {tab === "approvals" ? (
        <div className="space-y-3">
          <Panel
            flush
            title={t("approvalQueue")}
            description={t("approvalQueueDesc")}
            action={
              <Badge variant={reviewQueue.length > 0 ? "warning" : "success"}>
                {t("pendingApprovals")}: {formatNumber(reviewQueue.length, locale)}
              </Badge>
            }
          >
            <DataTable
              columns={approvalColumns}
              rows={reviewQueue}
              getRowId={(row) => row.id}
              caption={t("approvalQueue")}
              emptyTitle={t("noApprovals")}
              emptyDescription={t("noApprovalsHint")}
            />
          </Panel>
          <div className="flex flex-col gap-1.5 rounded-xl border border-border/70 bg-muted/25 px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
            <p className="flex items-start gap-1.5">
              <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              {t("reviewNote")}
            </p>
            <p className="flex items-start gap-1.5">
              <ShieldAlertIcon
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0"
              />
              {t("auditNote")}
            </p>
          </div>
        </div>
      ) : null}

      <Dialog
        open={Boolean(activeReport)}
        onOpenChange={(open) => {
          if (!open) setReviewId(null);
        }}
      >
        <DialogPopup className="max-w-3xl">
          {activeReport ? (
            <ReportReview
              key={activeReport.id}
              report={activeReport}
              onClose={() => setReviewId(null)}
              onStartReview={() => {
                setReportStatus(activeReport.id, "in_review");
                toast.success(t("inReviewSuccess"));
              }}
              onDecide={(decision, note) => {
                setReportStatus(activeReport.id, decision, note || undefined);
                toast.success(
                  decision === "resolved"
                    ? t("resolvedSuccess")
                    : t("dismissedSuccess"),
                );
                setReviewId(null);
              }}
            />
          ) : null}
        </DialogPopup>
      </Dialog>

      <Dialog
        open={Boolean(previewQuestion)}
        onOpenChange={(open) => {
          if (!open) setPreviewQuestion(null);
        }}
      >
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("targetContent")}</DialogTitle>
            <DialogDescription>
              {previewQuestion
                ? `${previewQuestion.code} · ${tEnums(`questionType.${previewQuestion.type}`)}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {previewQuestion ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={previewQuestion.status}
                  group="questionStatus"
                />
                <DifficultyBadge difficulty={previewQuestion.difficulty} />
                <Badge variant="muted">
                  {t("marks")}: {previewQuestion.marks}
                </Badge>
                <span className="text-[11px] text-muted-foreground">
                  {previewQuestion.author}
                </span>
              </div>
              <p className="text-sm leading-relaxed font-medium">
                {localized(previewQuestion.prompt, locale)}
              </p>
              <ul className="space-y-1.5">
                {previewQuestion.options.map((option, index) => (
                  <li
                    key={option.id}
                    className={cn(
                      "flex items-start gap-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed",
                      option.correct
                        ? "border-emerald-500/40 bg-emerald-500/5"
                        : "border-border/70",
                    )}
                  >
                    <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="min-w-0 flex-1">
                      {localized(option.text, locale)}
                    </span>
                    {option.correct ? (
                      <CheckCircle2Icon
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0 text-emerald-500"
                      />
                    ) : null}
                  </li>
                ))}
              </ul>
              {localized(previewQuestion.explanation, locale) ? (
                <p className="rounded-lg border border-border/70 bg-muted/25 p-3 text-xs leading-relaxed text-muted-foreground">
                  {localized(previewQuestion.explanation, locale)}
                </p>
              ) : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewQuestion(null)}>
              {tActions("close")}
            </Button>
            {previewQuestion ? (
              <Link
                href={`/admin/questions/${previewQuestion.id}`}
                className={buttonVariants({ size: "sm", className: "gap-1.5" })}
              >
                <ExternalLinkIcon aria-hidden="true" />
                {t("openInBank")}
              </Link>
            ) : null}
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}

function ReportReview({
  report,
  onClose,
  onStartReview,
  onDecide,
}: {
  report: ModerationReport;
  onClose: () => void;
  onStartReview: () => void;
  onDecide: (decision: Decision, note: string) => void;
}) {
  const t = useTranslations("Admin.moderation");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const { questions, materials, academicNodes } = useAdminStore();
  const actor = useAdminActor();
  const [note, setNote] = useState("");
  const [pendingDecision, setPendingDecision] = useState<Decision | null>(
    null,
  );

  const target = getReportTarget(report, questions, materials);
  const decided =
    report.status === "resolved" || report.status === "dismissed";
  const isOpen = report.status === "open";

  const decisionCards: Record<
    Decision,
    { title: string; description: string; confirm: string }
  > = {
    resolved: {
      title: t("resolveTitle"),
      description: t("resolveDesc"),
      confirm: t("confirmResolve"),
    },
    dismissed: {
      title: t("dismissTitle"),
      description: t("dismissDesc"),
      confirm: t("confirmDismiss"),
    },
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("reviewTitle")}</DialogTitle>
        <DialogDescription>{t("reviewDesc")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={report.status} group="reportStatus" />
          <SeverityBadge severity={report.severity} />
          <Badge variant="outline">
            {tEnums(`reportTarget.${report.targetType}`)}
          </Badge>
          <span className="font-mono text-[10px] text-muted-foreground">
            {report.id}
          </span>
        </div>

        <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t("reportDetails")}
          </h3>
          <dl className="mt-2 grid gap-x-5 gap-y-2 text-xs sm:grid-cols-2">
            <div className="min-w-0 space-y-0.5">
              <dt className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                {t("reporter")}
              </dt>
              <dd className="font-medium">{report.reporter}</dd>
            </div>
            <div className="min-w-0 space-y-0.5">
              <dt className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                {t("submitted")}
              </dt>
              <dd>{formatDateTime(report.createdAt, locale)}</dd>
            </div>
            <div className="min-w-0 space-y-0.5 sm:col-span-2">
              <dt className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                {t("reason")}
              </dt>
              <dd className="font-medium">{report.reason}</dd>
            </div>
            <div className="min-w-0 space-y-0.5 sm:col-span-2">
              <dt className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                {t("details")}
              </dt>
              <dd className="leading-relaxed text-muted-foreground">
                {report.details}
              </dd>
            </div>
          </dl>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t("targetContent")}
          </h3>
          {target ? (
            <ReportTargetContent
              report={report}
              target={target}
              nodes={academicNodes}
            />
          ) : (
            <p className="flex items-start gap-2 rounded-xl border border-dashed border-border/70 px-3.5 py-4 text-xs text-muted-foreground">
              <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              {t("unknownTarget")}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t("history")}
          </h3>
          <ol className="space-y-2 border-s border-border ms-1.5 ps-4">
            <TimelineItem
              label={t("timelineCreated")}
              time={formatDateTime(report.createdAt, locale)}
            />
            {!isOpen ? (
              <TimelineItem
                label={t("timelineReview")}
                time={formatDateTime(
                  report.status === "in_review"
                    ? report.updatedAt
                    : report.createdAt,
                  locale,
                )}
              />
            ) : null}
            {decided ? (
              <TimelineItem
                label={t("timelineDecision")}
                time={formatDateTime(report.updatedAt, locale)}
              />
            ) : null}
          </ol>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="moderation-resolution-note"
            className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
          >
            {t("resolutionNote")}
          </label>
          {decided ? (
            <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3">
              <p className="text-xs leading-relaxed">
                {report.resolutionNote || t("noResolution")}
              </p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                {t("reviewedBy")}: {actor.name}
              </p>
            </div>
          ) : (
            <Textarea
              id="moderation-resolution-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("resolutionPlaceholder")}
              rows={3}
            />
          )}
        </div>

        {pendingDecision && !decided ? (
          <div
            className={cn(
              "space-y-3 rounded-xl border px-3.5 py-3",
              pendingDecision === "resolved"
                ? "border-emerald-500/30 bg-emerald-500/5"
                : "border-amber-500/30 bg-amber-500/5",
            )}
          >
            <div className="space-y-0.5">
              <p className="text-xs font-semibold">
                {decisionCards[pendingDecision].title}
              </p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {decisionCards[pendingDecision].description}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                size="xs"
                className="h-8"
                onClick={() => setPendingDecision(null)}
              >
                {tActions("cancel")}
              </Button>
              <Button
                size="xs"
                variant={
                  pendingDecision === "resolved" ? "default" : "destructive"
                }
                className="h-8 gap-1.5"
                onClick={() => onDecide(pendingDecision, note.trim())}
              >
                {pendingDecision === "resolved" ? (
                  <CheckCircle2Icon aria-hidden="true" />
                ) : (
                  <XIcon aria-hidden="true" />
                )}
                {decisionCards[pendingDecision].confirm}
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {tActions("close")}
        </Button>
        {isOpen ? (
          <Button
            variant="outline"
            className="gap-1.5"
            onClick={onStartReview}
          >
            <ClockIcon aria-hidden="true" />
            {t("review")}
          </Button>
        ) : null}
        {!decided ? (
          <>
            <Button
              variant="outline"
              className="gap-1.5"
              onClick={() => setPendingDecision("dismissed")}
            >
              <XIcon aria-hidden="true" />
              {t("dismiss")}
            </Button>
            <Button
              className="gap-1.5"
              onClick={() => setPendingDecision("resolved")}
            >
              <CheckCircle2Icon aria-hidden="true" />
              {t("resolve")}
            </Button>
          </>
        ) : null}
      </DialogFooter>
    </>
  );
}

function TimelineItem({ label, time }: { label: string; time: string }) {
  return (
    <li className="relative flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
      <span
        aria-hidden="true"
        className="absolute top-1.5 -start-[21px] size-2 rounded-full bg-primary"
      />
      <span className="font-medium">{label}</span>
      <span className="text-[11px] text-muted-foreground">{time}</span>
    </li>
  );
}

function ReportTargetContent({
  report,
  target,
  nodes,
}: {
  report: ModerationReport;
  target: Question | Material;
  nodes: AcademicNode[];
}) {
  const t = useTranslations("Admin.moderation");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();

  if ("prompt" in target) {
    const subjectLabel = nodeName(nodes, target.subjectId, locale);
    return (
      <div className="space-y-3 rounded-xl border border-border/70 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            {report.targetType === "answer"
              ? t("targetAnswer")
              : t("targetQuestion")}
          </Badge>
          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {target.code}
          </span>
          <DifficultyBadge difficulty={target.difficulty} />
          <Badge variant="muted">
            {t("marks")}: {formatNumber(target.marks, locale)}
          </Badge>
          <span className="ms-auto text-[11px] text-muted-foreground">
            {subjectLabel}
          </span>
        </div>
        <p className="text-sm leading-relaxed font-medium">
          {localized(target.prompt, locale)}
        </p>
        <ul className="space-y-1.5">
          {target.options.map((option, index) => (
            <li
              key={option.id}
              className={cn(
                "flex items-start gap-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed",
                option.correct
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : "border-border/70",
              )}
            >
              <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
                {String.fromCharCode(65 + index)}
              </span>
              <span className="min-w-0 flex-1">
                {localized(option.text, locale)}
              </span>
              {option.correct ? (
                <CheckCircle2Icon
                  aria-hidden="true"
                  className="mt-0.5 size-3.5 shrink-0 text-emerald-500"
                />
              ) : null}
            </li>
          ))}
        </ul>
        {localized(target.explanation, locale) ? (
          <div className="rounded-lg border border-border/60 bg-muted/25 px-3 py-2">
            <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
              {t("currentContent")}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              {localized(target.explanation, locale)}
            </p>
          </div>
        ) : null}
        {report.targetType === "answer" ? (
          <p className="text-[11px] text-muted-foreground">
            {t("reportedAnswer")}:{" "}
            {target.options
              .filter((option) => option.correct)
              .map((option) => localized(option.text, locale))
              .join(" · ") || "—"}
          </p>
        ) : null}
        <Link
          href={`/admin/questions/${target.id}`}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary outline-none hover:underline focus-visible:underline"
        >
          <ExternalLinkIcon aria-hidden="true" className="size-3" />
          {t("openInBank")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-border/70 p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{t("targetMaterial")}</Badge>
        <Badge variant="info">{tEnums(`materialType.${target.type}`)}</Badge>
        <StatusBadge status={target.status} group="materialStatus" />
        <span className="ms-auto font-mono text-[10px] text-muted-foreground">
          {target.fileName}
        </span>
      </div>
      <div className="space-y-1">
        <h4 className="text-sm font-semibold">
          {localized(target.title, locale)}
        </h4>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {localized(target.description, locale) || "—"}
        </p>
      </div>
      <p className="text-[11px] text-muted-foreground">
        {nodeName(nodes, target.subjectId, locale)} ·{" "}
        {nodeName(nodes, target.levelId, locale)}
      </p>
    </div>
  );
}
