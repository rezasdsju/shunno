"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArchiveIcon,
  ArrowLeftIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  EyeIcon,
  InfoIcon,
  PencilIcon,
  RefreshCwIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  TargetIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react";
import { toast } from "sonner";
import { BarChart } from "@/components/admin/ui/charts";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { InfoRow } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { EmptyState, PageSkeleton } from "@/components/admin/ui/states";
import {
  DifficultyBadge,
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
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import {
  formatDateTime,
  formatNumber,
  formatPercent,
  formatTime,
  localized,
} from "@/lib/admin/format";
import {
  getExamQuestionMarks,
  nodePathLabel,
} from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import type {
  Exam,
  ExamAttempt,
  Question,
} from "@/lib/admin/types";
import { cn } from "@/lib/utils";

type DetailTab = "overview" | "questions" | "monitoring";

export default function ExamDetailPage() {
  const params = useParams<{ examId: string }>();
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ExamDetail examId={params.examId} />
    </Suspense>
  );
}

function ExamDetail({ examId }: { examId: string }) {
  const t = useTranslations("Admin.examDetail");
  const tEditor = useTranslations("Admin.examEditor");
  const { hydrated, exams } = useAdminStore();
  const exam = exams.find((item) => item.id === examId);

  if (!hydrated) {
    return <PageSkeleton />;
  }

  if (!exam) {
    return (
      <Panel title={tEditor("notFoundTitle")}>
        <EmptyState
          icon={EyeIcon}
          title={tEditor("notFoundTitle")}
          description={tEditor("notFoundDesc")}
          action={
            <Link
              href="/admin/exams"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "gap-1.5",
              })}
            >
              <ArrowLeftIcon aria-hidden="true" />
              {t("back")}
            </Link>
          }
        />
      </Panel>
    );
  }

  return <ExamDetailContent key={exam.id} exam={exam} />;
}

function ExamDetailContent({ exam }: { exam: Exam }) {
  const t = useTranslations("Admin.examDetail");
  const tCommon = useTranslations("Admin.common");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const tEditor = useTranslations("Admin.questionEditor");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    questions,
    submissions,
    attempts,
    students,
    academicNodes,
    duplicateExam,
    setExamStatus,
  } = useAdminStore();

  const tabParam = searchParams.get("tab");
  const tab: DetailTab =
    tabParam === "questions" || tabParam === "monitoring"
      ? tabParam
      : "overview";

  const setTab = (next: string) => {
    const nextParams = new URLSearchParams(searchParams.toString());
    if (next === "overview") {
      nextParams.delete("tab");
    } else {
      nextParams.set("tab", next);
    }
    const query = nextParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(() =>
    new Date().toISOString(),
  );

  useEffect(() => {
    if (!autoRefresh) {
      return;
    }
    const timer = window.setInterval(() => {
      setLastUpdated(new Date().toISOString());
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [autoRefresh]);

  const examQuestions = useMemo(
    () =>
      exam.questionIds
        .map((id) => questions.find((question) => question.id === id))
        .filter((question): question is Question => Boolean(question)),
    [exam.questionIds, questions],
  );

  const examSubmissions = useMemo(
    () => submissions.filter((item) => item.examId === exam.id),
    [exam.id, submissions],
  );

  const examAttempts = useMemo(
    () => attempts.filter((item) => item.examId === exam.id),
    [attempts, exam.id],
  );

  const scoreBands = useMemo(() => {
    const bands = [
      { key: "0-39" as const, count: 0 },
      { key: "40-59" as const, count: 0 },
      { key: "60-79" as const, count: 0 },
      { key: "80-100" as const, count: 0 },
    ];
    for (const submission of examSubmissions) {
      if (submission.percentage < 40) bands[0].count += 1;
      else if (submission.percentage < 60) bands[1].count += 1;
      else if (submission.percentage < 80) bands[2].count += 1;
      else bands[3].count += 1;
    }
    return bands;
  }, [examSubmissions]);

  const integrity = useMemo(() => {
    const flagged = examAttempts.filter(
      (attempt) => attempt.integrity === "flagged",
    ).length;
    const live = examAttempts.filter(
      (attempt) => attempt.status === "in-progress",
    ).length;
    return {
      flagged,
      clean: examAttempts.length - flagged,
      live,
      completed: examAttempts.length - live,
    };
  }, [examAttempts]);

  const totalQuestionMarks = getExamQuestionMarks(questions, exam.questionIds);
  const displayMarks = exam.totalMarks || totalQuestionMarks;
  const taxonomyLabel = nodePathLabel(
    academicNodes,
    exam.subjectId ?? exam.examCategoryId ?? exam.classId ?? exam.levelId,
    locale,
  );
  const flaggedSubmissions = examSubmissions.filter(
    (submission) => submission.status === "flagged",
  ).length;

  const handleDuplicate = () => {
    duplicateExam(exam.id);
    toast.success(t("duplicateSuccess"));
  };

  const handlePublish = () => {
    setExamStatus(exam.id, "live");
    toast.success(t("publishSuccess"));
  };

  const handleArchive = () => {
    setExamStatus(exam.id, "archived");
    toast.success(t("archiveSuccess"));
  };

  const questionColumns: DataTableColumn<{ question: Question; index: number }>[] =
    [
      {
        id: "index",
        header: "#",
        headerClassName: "w-10",
        cell: (row) => (
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {row.index + 1}
          </span>
        ),
      },
      {
        id: "question",
        header: t("questions"),
        sortable: true,
        sortValue: (row) => row.question.code,
        className: "min-w-[240px] max-w-[380px]",
        cell: (row) => (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {row.question.code}
              </span>
              <StatusBadge
                status={row.question.status}
                group="questionStatus"
              />
            </div>
            <p className="line-clamp-2 text-xs leading-relaxed font-medium">
              {localized(row.question.prompt, locale)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {nodePathLabel(academicNodes, row.question.subjectId, locale)}
            </p>
          </div>
        ),
      },
      {
        id: "type",
        header: t("questionType"),
        sortable: true,
        sortValue: (row) => row.question.type,
        cell: (row) => (
          <span className="text-xs">
            {tEnums(`questionType.${row.question.type}`)}
          </span>
        ),
      },
      {
        id: "difficulty",
        header: t("questionDifficulty"),
        sortable: true,
        sortValue: (row) => row.question.difficulty,
        cell: (row) => <DifficultyBadge difficulty={row.question.difficulty} />,
      },
      {
        id: "answer",
        header: t("correctAnswer"),
        className: "min-w-[160px] max-w-[240px]",
        cell: (row) => {
          const correct = row.question.options.filter(
            (option) => option.correct,
          );
          if (correct.length === 0) {
            return (
              <span className="text-xs text-muted-foreground">
                {t("noAnswerKey")}
              </span>
            );
          }
          return (
            <span className="line-clamp-2 text-xs leading-relaxed">
              {correct
                .map((option) => localized(option.text, locale))
                .join(" · ")}
            </span>
          );
        },
      },
      {
        id: "marks",
        header: t("marks"),
        sortable: true,
        sortValue: (row) => row.question.marks,
        align: "right",
        cell: (row) => (
          <span className="text-xs font-medium tabular-nums">
            {formatNumber(row.question.marks, locale)}
          </span>
        ),
      },
      {
        id: "actions",
        header: tCommon("actions"),
        align: "right",
        headerClassName: "w-24",
        cell: (row) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("questionPreview")}
              onClick={() => setPreviewQuestion(row.question)}
            >
              <EyeIcon aria-hidden="true" />
            </Button>
            <Link
              href={`/admin/questions/${row.question.id}`}
              aria-label={t("openQuestion")}
              className={buttonVariants({
                variant: "ghost",
                size: "icon-sm",
              })}
            >
              <ExternalLinkIcon aria-hidden="true" />
            </Link>
          </div>
        ),
      },
    ];

  const questionRows = examQuestions.map((question, index) => ({
    question,
    index,
  }));

  const attemptRows = examAttempts
    .map((attempt) => ({
      attempt,
      student: students.find((item) => item.id === attempt.studentId),
    }))
    .sort((a, b) => {
      const aLive = a.attempt.status === "in-progress" ? 0 : 1;
      const bLive = b.attempt.status === "in-progress" ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;
      return b.attempt.startedAt.localeCompare(a.attempt.startedAt);
    });

  const attemptColumns: DataTableColumn<{
    attempt: ExamAttempt;
    student: (typeof students)[number] | undefined;
  }>[] = [
    {
      id: "student",
      header: t("student"),
      sortable: true,
      sortValue: (row) => row.student?.name ?? row.attempt.studentId,
      className: "min-w-[180px]",
      cell: (row) => (
        <div className="space-y-0.5">
          <Link
            href={`/admin/students/${row.attempt.studentId}`}
            className="text-sm font-medium outline-none hover:text-primary focus-visible:underline"
          >
            {row.student?.name ?? row.attempt.studentId}
          </Link>
          <p className="font-mono text-[10px] text-muted-foreground">
            {row.attempt.id}
          </p>
        </div>
      ),
    },
    {
      id: "progress",
      header: t("progress"),
      sortable: true,
      sortValue: (row) =>
        row.attempt.total > 0 ? row.attempt.answered / row.attempt.total : 0,
      className: "min-w-[160px]",
      cell: (row) => (
        <div className="space-y-1.5">
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {t("answered", {
              answered: row.attempt.answered,
              total: row.attempt.total,
            })}
          </p>
          <Progress
            value={
              row.attempt.total > 0
                ? (row.attempt.answered / row.attempt.total) * 100
                : 0
            }
            aria-label={t("progress")}
          />
        </div>
      ),
    },
    {
      id: "timeLeft",
      header: t("timeLeft", { minutes: "" }).trim(),
      sortable: true,
      sortValue: (row) => row.attempt.timeRemainingMinutes ?? 0,
      cell: (row) =>
        row.attempt.status === "in-progress" &&
        row.attempt.timeRemainingMinutes !== undefined ? (
          <span className="text-xs tabular-nums">
            {t("timeLeft", {
              minutes: formatNumber(row.attempt.timeRemainingMinutes, locale),
            })}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: "integrity",
      header: t("integrity"),
      sortable: true,
      sortValue: (row) => row.attempt.integrity,
      cell: (row) => {
        const variant =
          row.attempt.integrity === "flagged"
            ? "destructive"
            : row.attempt.integrity === "warning"
              ? "warning"
              : "success";
        return (
          <Badge variant={variant} className="gap-1.5">
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                row.attempt.integrity === "flagged"
                  ? "bg-destructive"
                  : row.attempt.integrity === "warning"
                    ? "bg-amber-500"
                    : "bg-emerald-500",
              )}
            />
            {t(row.attempt.integrity)}
          </Badge>
        );
      },
    },
    {
      id: "score",
      header: t("score"),
      sortable: true,
      sortValue: (row) => row.attempt.score ?? -1,
      align: "right",
      cell: (row) =>
        row.attempt.score !== undefined ? (
          <span className="text-xs font-medium tabular-nums">
            {formatPercent(row.attempt.score, locale)}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: "status",
      header: t("status"),
      sortable: true,
      sortValue: (row) => row.attempt.status,
      cell: (row) => (
        <StatusBadge status={row.attempt.status} group="attemptStatus" />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin/exams"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:underline"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
          {t("back")}
        </Link>
      </div>

      <PageHeader
        eyebrow={`${tEnums(`examType.${exam.type}`)} · ${exam.id}`}
        title={localized(exam.title, locale)}
        description={
          localized(exam.description, locale) || undefined
        }
        actions={
          <>
            <Link
              href={`/admin/exams/${exam.id}/edit`}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "h-9 gap-1.5",
              })}
            >
              <PencilIcon aria-hidden="true" />
              {t("edit")}
            </Link>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={handleDuplicate}
            >
              <CopyIcon aria-hidden="true" />
              {t("duplicate")}
            </Button>
            {exam.status === "draft" || exam.status === "scheduled" ? (
              <Button
                size="sm"
                className="h-9 gap-1.5"
                onClick={handlePublish}
              >
                <CheckCircle2Icon aria-hidden="true" />
                {t("publish")}
              </Button>
            ) : null}
            {exam.status !== "archived" ? (
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5"
                onClick={handleArchive}
              >
                <ArchiveIcon aria-hidden="true" />
                {t("archive")}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <StatusBadge status={exam.status} group="examStatus" />
        <Badge variant="info" className="capitalize">
          {tEnums(`examType.${exam.type}`)}
        </Badge>
        <span className="inline-flex items-center gap-1">
          <UsersIcon aria-hidden="true" className="size-3.5" />
          {tEnums(`access.${exam.access}`)}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {t("updated")}: {formatDateTime(exam.updatedAt, locale)}
        </span>
      </div>

      <TabList
        value={tab}
        onChange={setTab}
        items={[
          { id: "overview", label: t("overviewTab") },
          {
            id: "questions",
            label: t("questionsTab"),
            count: examQuestions.length,
          },
          {
            id: "monitoring",
            label: t("monitoringTab"),
            count: examAttempts.length,
          },
        ]}
      />

      {tab === "overview" ? (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">{t("overviewTabDesc")}</p>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <DetailStat
              label={t("participants")}
              value={formatNumber(exam.participants, locale)}
              icon={<UsersIcon aria-hidden="true" />}
              accent="primary"
            />
            <DetailStat
              label={t("submitted")}
              value={formatNumber(exam.submitted, locale)}
              icon={<ClipboardCheckIcon aria-hidden="true" />}
              accent="sky"
            />
            <DetailStat
              label={t("avgScore")}
              value={formatPercent(exam.avgScore, locale)}
              icon={<TrendingUpIcon aria-hidden="true" />}
              accent="violet"
            />
            <DetailStat
              label={t("passRate")}
              value={formatPercent(exam.passRate, locale)}
              icon={<TargetIcon aria-hidden="true" />}
              accent="emerald"
            />
            <DetailStat
              label={t("suspiciousFlags")}
              value={formatNumber(
                Math.max(exam.suspicious, flaggedSubmissions),
                locale,
              )}
              icon={<ShieldAlertIcon aria-hidden="true" />}
              accent="amber"
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-4">
              <Panel
                title={t("performanceTitle")}
                description={t("performanceDesc")}
              >
                {examSubmissions.length > 0 ? (
                  <BarChart
                    ariaLabel={t("scoreDistribution")}
                    labels={scoreBands.map((band) =>
                      t(`scoreBands.${band.key}`),
                    )}
                    values={scoreBands.map((band) => band.count)}
                  />
                ) : (
                  <EmptyState
                    icon={TrendingUpIcon}
                    title={t("noSubmissions")}
                    description={t("noSubmissionsHint")}
                  />
                )}
              </Panel>

              <Panel
                title={t("integrityTitle")}
                description={t("integrityDesc")}
              >
                {examAttempts.length === 0 ? (
                  <EmptyState
                    icon={ShieldCheckIcon}
                    title={t("noFlags")}
                    description={t("noFlagsHint")}
                    className="py-8"
                  />
                ) : (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-destructive/5 px-3 py-2.5">
                        <span className="text-xs font-medium text-destructive">
                          {t("flaggedAttempts", {
                            count: formatNumber(integrity.flagged, locale),
                          })}
                        </span>
                        <ShieldAlertIcon
                          aria-hidden="true"
                          className="size-4 text-destructive"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-emerald-500/5 px-3 py-2.5">
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          {t("cleanAttempts", {
                            count: formatNumber(integrity.clean, locale),
                          })}
                        </span>
                        <ShieldCheckIcon
                          aria-hidden="true"
                          className="size-4 text-emerald-500"
                        />
                      </div>
                    </div>
                    <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                      <InfoRow label={t("liveAttempts")}>
                        {formatNumber(integrity.live, locale)}
                      </InfoRow>
                      <InfoRow label={t("completedAttempts")}>
                        {formatNumber(integrity.completed, locale)}
                      </InfoRow>
                    </dl>
                    {integrity.flagged === 0 ? (
                      <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2Icon
                          aria-hidden="true"
                          className="size-3.5"
                        />
                        {t("noFlags")}
                      </p>
                    ) : null}
                  </div>
                )}
              </Panel>
            </div>

            <div className="space-y-4">
              <Panel
                title={t("examInfoTitle")}
                description={t("examInfoDesc")}
              >
                <dl className="divide-y divide-border/50">
                  <InfoRow label={t("status")}>
                    <StatusBadge status={exam.status} group="examStatus" />
                  </InfoRow>
                  <InfoRow label={t("questions")}>
                    {formatNumber(examQuestions.length, locale)}
                  </InfoRow>
                  <InfoRow label={t("totalMarks")}>
                    {formatNumber(displayMarks, locale)}
                  </InfoRow>
                  <InfoRow label={t("duration")}>
                    {formatNumber(exam.durationMinutes, locale)}{" "}
                    {tCommon("minutes")}
                  </InfoRow>
                  <InfoRow label={t("passMark")}>
                    {formatPercent(exam.passMark, locale)}
                  </InfoRow>
                  <InfoRow label={t("access")}>
                    {tEnums(`access.${exam.access}`)}
                  </InfoRow>
                  <InfoRow label={t("attempts")}>
                    {formatNumber(exam.attemptsAllowed, locale)}
                  </InfoRow>
                  <InfoRow label={tCommon("category")}>{taxonomyLabel}</InfoRow>
                  <InfoRow label={t("schedule")}>
                    {exam.availability ? (
                      <span className="block space-y-0.5">
                        <span className="block">
                          <span className="text-muted-foreground">
                            {t("scheduleStart")}:{" "}
                          </span>
                          {formatDateTime(exam.availability.start, locale)}
                        </span>
                        <span className="block">
                          <span className="text-muted-foreground">
                            {t("scheduleEnd")}:{" "}
                          </span>
                          {formatDateTime(exam.availability.end, locale)}
                        </span>
                      </span>
                    ) : (
                      t("alwaysAvailable")
                    )}
                  </InfoRow>
                  <InfoRow label={t("createdBy")}>{exam.author}</InfoRow>
                  <InfoRow label={t("updated")}>
                    {formatDateTime(exam.updatedAt, locale)}
                  </InfoRow>
                </dl>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {exam.shuffleQuestions ? (
                    <Badge variant="muted">{tCommon("shuffle")}</Badge>
                  ) : null}
                  {exam.negativeMarking ? (
                    <Badge variant="muted">{tCommon("negativeMarking")}</Badge>
                  ) : null}
                  {exam.showResult ? (
                    <Badge variant="muted">{tCommon("showResult")}</Badge>
                  ) : null}
                </div>
              </Panel>

              <Panel title={t("instructions")}>
                {localized(exam.instructions, locale) ? (
                  <p className="text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
                    {localized(exam.instructions, locale)}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {tCommon("noData")}
                  </p>
                )}
              </Panel>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "questions" ? (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">{t("questionsTabDesc")}</p>
          <Panel
            flush
            title={t("questionListTitle")}
            description={t("questionListDesc")}
            action={
              <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground tabular-nums">
                {t("totalQuestions", {
                  count: formatNumber(examQuestions.length, locale),
                })}{" "}
                ·{" "}
                {t("marksTotal", {
                  marks: formatNumber(totalQuestionMarks, locale),
                })}
              </span>
            }
          >
            <DataTable
              columns={questionColumns}
              rows={questionRows}
              getRowId={(row) => row.question.id}
              caption={t("questionListTitle")}
              initialSort={{ id: "index", direction: "asc" }}
              emptyTitle={tCommon("noResults")}
              emptyDescription={tCommon("noResultsHint")}
            />
          </Panel>
        </div>
      ) : null}

      {tab === "monitoring" ? (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">{t("monitoringTabDesc")}</p>

          {exam.status !== "live" ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-3 text-xs">
              <CalendarClockIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <div className="space-y-0.5">
                <p className="font-medium">{t("notLive")}</p>
                {exam.availability ? (
                  <p className="text-muted-foreground">
                    {t("startsIn", {
                      date: formatDateTime(exam.availability.start, locale),
                    })}{" "}
                    ·{" "}
                    {t("endsOn", {
                      date: formatDateTime(exam.availability.end, locale),
                    })}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <DetailStat
              label={t("liveAttempts")}
              value={formatNumber(integrity.live, locale)}
              icon={<RefreshCwIcon aria-hidden="true" />}
              accent="sky"
            />
            <DetailStat
              label={t("completedAttempts")}
              value={formatNumber(integrity.completed, locale)}
              icon={<ClipboardCheckIcon aria-hidden="true" />}
              accent="emerald"
            />
            <DetailStat
              label={t("suspicious")}
              value={formatNumber(integrity.flagged, locale)}
              icon={<ShieldAlertIcon aria-hidden="true" />}
              accent="amber"
            />
          </div>

          <Panel
            flush
            title={t("monitoringTitle")}
            description={t("monitoringDesc")}
            action={
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <Switch
                    id="exam-auto-refresh"
                    checked={autoRefresh}
                    onCheckedChange={setAutoRefresh}
                    aria-label={t("autoRefresh")}
                  />
                  <label
                    htmlFor="exam-auto-refresh"
                    className="cursor-pointer text-xs font-medium"
                  >
                    {t("autoRefresh")}
                  </label>
                </div>
                <span className="hidden text-[11px] text-muted-foreground sm:inline">
                  {t("lastUpdated")}: {formatTime(lastUpdated, locale)}
                </span>
                <Button
                  variant="outline"
                  size="xs"
                  className="h-8 gap-1.5"
                  onClick={() => setLastUpdated(new Date().toISOString())}
                >
                  <RefreshCwIcon aria-hidden="true" />
                  {t("refresh")}
                </Button>
              </div>
            }
          >
            <div className="flex items-start gap-2 border-b border-border/60 bg-muted/25 px-4 py-2.5 text-[11px] leading-relaxed text-muted-foreground sm:px-5">
              <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              <p>{t("monitoringNote")}</p>
            </div>
            <DataTable
              columns={attemptColumns}
              rows={attemptRows}
              getRowId={(row) => row.attempt.id}
              caption={t("monitoringTitle")}
              emptyTitle={t("monitoringEmpty")}
              emptyDescription={t("monitoringEmptyHint")}
            />
          </Panel>

          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
            <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            {t("suspiciousHint")}
          </p>
        </div>
      ) : null}

      <Dialog
        open={Boolean(previewQuestion)}
        onOpenChange={(open) => {
          if (!open) setPreviewQuestion(null);
        }}
      >
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("questionPreview")}</DialogTitle>
            <DialogDescription>
              {previewQuestion
                ? `${previewQuestion.code} · ${tEnums(
                    `questionType.${previewQuestion.type}`,
                  )}`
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
                  {nodePathLabel(
                    academicNodes,
                    previewQuestion.subjectId,
                    locale,
                  )}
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
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {tEditor("explanationTitle")}
                  </p>
                  <p className="rounded-lg border border-border/70 bg-muted/25 p-3 text-xs leading-relaxed text-muted-foreground">
                    {localized(previewQuestion.explanation, locale)}
                  </p>
                </div>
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
                {t("openQuestion")}
              </Link>
            ) : null}
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}

const DETAIL_ACCENTS = {
  primary: "bg-primary/10 text-primary",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
  sky: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
} as const;

function DetailStat({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent: keyof typeof DETAIL_ACCENTS;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-xs">
      <span
        className={cn(
          "inline-flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4",
          DETAIL_ACCENTS[accent],
        )}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-muted-foreground">{label}</p>
        <p className="text-lg leading-tight font-semibold tabular-nums">
          {value}
        </p>
      </div>
    </div>
  );
}
