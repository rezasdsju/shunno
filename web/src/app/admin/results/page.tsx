"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  BadgeCheckIcon,
  DownloadIcon,
  EyeIcon,
  FlagIcon,
  ShieldAlertIcon,
  TrendingUpIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { BarChart, HorizontalBars } from "@/components/admin/ui/charts";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Pagination } from "@/components/admin/ui/pagination";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { PageSkeleton } from "@/components/admin/ui/states";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { TabList } from "@/components/admin/ui/tabs";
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
  formatPercent,
  localized,
} from "@/lib/admin/format";
import { searchText } from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import type { Exam, Submission, SubmissionAnswer } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

type ResultsTab = "submissions" | "rankings";

export default function ResultsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ResultsContent />
    </Suspense>
  );
}

function ResultsContent() {
  const t = useTranslations("Admin.results");
  const tCommon = useTranslations("Admin.common");
  const tEnums = useTranslations("Admin.enums");
  const tExamDetail = useTranslations("Admin.examDetail");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    hydrated,
    submissions,
    exams,
    students,
  } = useAdminStore();

  const [tab, setTab] = useState<ResultsTab>("submissions");
  const [search, setSearch] = useState("");
  const [examId, setExamId] = useState("all");
  const [status, setStatus] = useState("all");
  const [integrity, setIntegrity] = useState("all");
  const [rankingExamId, setRankingExamId] = useState("all");
  const [topN, setTopN] = useState(10);
  const [reviewId, setReviewId] = useState<string | null>(() =>
    searchParams.get("submission"),
  );

  const examById = useMemo(() => {
    const map = new Map<string, Exam>();
    for (const exam of exams) {
      map.set(exam.id, exam);
    }
    return map;
  }, [exams]);

  const studentById = useMemo(() => {
    const map = new Map(students.map((student) => [student.id, student]));
    return map;
  }, [students]);

  const examsWithSubmissions = useMemo(() => {
    const ids = new Set(submissions.map((submission) => submission.examId));
    return exams.filter((exam) => ids.has(exam.id));
  }, [exams, submissions]);

  const stats = useMemo(() => {
    const total = submissions.length;
    const evaluated = submissions.filter(
      (submission) => submission.status === "evaluated",
    ).length;
    const flagged = submissions.filter(
      (submission) => submission.status === "flagged",
    ).length;
    const avgScore =
      total > 0
        ? submissions.reduce(
            (sum, submission) => sum + submission.percentage,
            0,
          ) / total
        : 0;
    return { total, evaluated, flagged, avgScore };
  }, [submissions]);

  const filterKey = `${search}|${examId}|${status}|${integrity}`;

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return submissions
      .filter((submission) => {
        if (examId !== "all" && submission.examId !== examId) return false;
        if (status !== "all" && submission.status !== status) return false;
        if (integrity === "flagged" && submission.flags.length === 0) {
          return false;
        }
        if (integrity === "clean" && submission.flags.length > 0) return false;
        if (query) {
          const student = studentById.get(submission.studentId);
          const exam = examById.get(submission.examId);
          const haystack = searchText(
            submission.id,
            student?.name,
            student?.email,
            exam?.title.en,
            exam?.title.bn,
          );
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }, [
    examById,
    examId,
    integrity,
    search,
    status,
    studentById,
    submissions,
  ]);

  const pagination = usePagination(filtered, PAGE_SIZE, filterKey);

  const activeFilterCount = [
    search.trim(),
    examId !== "all" ? examId : "",
    status !== "all" ? status : "",
    integrity !== "all" ? integrity : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setExamId("all");
    setStatus("all");
    setIntegrity("all");
  };

  const scoreBands = useMemo(() => {
    const bands = [
      { key: "0-39" as const, count: 0 },
      { key: "40-59" as const, count: 0 },
      { key: "60-79" as const, count: 0 },
      { key: "80-100" as const, count: 0 },
    ];
    for (const submission of filtered) {
      if (submission.percentage < 40) bands[0].count += 1;
      else if (submission.percentage < 60) bands[1].count += 1;
      else if (submission.percentage < 80) bands[2].count += 1;
      else bands[3].count += 1;
    }
    return bands;
  }, [filtered]);

  const passRateItems = useMemo(() => {
    return exams
      .filter(
        (exam) =>
          exam.submitted > 0 && (examId === "all" || exam.id === examId),
      )
      .sort((a, b) => b.passRate - a.passRate)
      .slice(0, 6)
      .map((exam) => ({
        id: exam.id,
        label: localized(exam.title, locale),
        value: exam.passRate,
      }));
  }, [examId, exams, locale]);

  const ranked = useMemo(() => {
    return submissions
      .filter(
        (submission) =>
          rankingExamId === "all" || submission.examId === rankingExamId,
      )
      .sort(
        (a, b) =>
          b.percentage - a.percentage ||
          a.timeSpentMinutes - b.timeSpentMinutes ||
          a.submittedAt.localeCompare(b.submittedAt),
      )
      .slice(0, topN)
      .map((submission, index) => ({ submission, rank: index + 1 }));
  }, [rankingExamId, submissions, topN]);

  const activeSubmission = reviewId
    ? submissions.find((submission) => submission.id === reviewId)
    : undefined;

  const closeReview = () => {
    setReviewId(null);
    if (searchParams.get("submission")) {
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.delete("submission");
      const query = nextParams.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    }
  };

  const openReview = (id: string) => {
    setReviewId(id);
  };

  const handleExport = () => {
    downloadCsv(
      "shunno-results.csv",
      filtered.map((submission) => {
        const student = studentById.get(submission.studentId);
        const exam = examById.get(submission.examId);
        return {
          submission_id: submission.id,
          student: student?.name ?? submission.studentId,
          student_email: student?.email ?? "",
          exam: exam?.title.en ?? submission.examId,
          score: submission.score,
          total_marks: submission.totalMarks,
          percentage: submission.percentage,
          rank: submission.rank,
          status: submission.status,
          time_spent_minutes: submission.timeSpentMinutes,
          submitted_at: submission.submittedAt,
          flags: submission.flags.join("; "),
        };
      }),
    );
    toast.success(t("exportSuccess"), {
      description: tCommon("exportSuccessHint"),
    });
  };

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const submissionColumns: DataTableColumn<Submission>[] = [
    {
      id: "student",
      header: t("tableStudent"),
      sortable: true,
      sortValue: (row) => studentById.get(row.studentId)?.name ?? row.studentId,
      className: "min-w-[180px]",
      cell: (row) => {
        const student = studentById.get(row.studentId);
        return (
          <div className="space-y-0.5">
            <Link
              href={`/admin/students/${row.studentId}`}
              className="text-sm font-medium outline-none hover:text-primary focus-visible:underline"
            >
              {student?.name ?? row.studentId}
            </Link>
            <p className="font-mono text-[10px] text-muted-foreground">
              {row.id}
            </p>
          </div>
        );
      },
    },
    {
      id: "exam",
      header: t("tableExam"),
      sortable: true,
      sortValue: (row) => examById.get(row.examId)?.title.en ?? row.examId,
      className: "min-w-[180px] max-w-[260px]",
      cell: (row) => {
        const exam = examById.get(row.examId);
        return exam ? (
          <Link
            href={`/admin/exams/${exam.id}`}
            className="line-clamp-2 text-xs font-medium outline-none hover:text-primary focus-visible:underline"
          >
            {localized(exam.title, locale)}
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">{row.examId}</span>
        );
      },
    },
    {
      id: "score",
      header: t("tableScore"),
      sortable: true,
      sortValue: (row) => row.score,
      align: "right",
      cell: (row) => (
        <span className="text-xs font-medium tabular-nums whitespace-nowrap">
          {t("scoreLabel", {
            score: formatNumber(row.score, locale),
            total: formatNumber(row.totalMarks, locale),
          })}
        </span>
      ),
    },
    {
      id: "percentage",
      header: t("tablePercentage"),
      sortable: true,
      sortValue: (row) => row.percentage,
      align: "right",
      cell: (row) => {
        const exam = examById.get(row.examId);
        const passed = exam
          ? row.percentage >= exam.passMark
          : row.percentage >= 50;
        return (
          <div className="flex flex-col items-end gap-0.5">
            <span className="text-xs font-medium tabular-nums">
              {formatPercent(row.percentage, locale)}
            </span>
            <Badge
              variant={passed ? "success" : "destructive"}
              className="px-1.5 py-0 text-[10px]"
            >
              {passed ? t("passed") : t("failed")}
            </Badge>
          </div>
        );
      },
    },
    {
      id: "rank",
      header: t("tableRank"),
      sortable: true,
      sortValue: (row) => row.rank,
      align: "right",
      cell: (row) => (
        <span className="text-xs tabular-nums">
          {t("rankLabel", { rank: formatNumber(row.rank, locale) })}
        </span>
      ),
    },
    {
      id: "time",
      header: t("tableTime"),
      sortable: true,
      sortValue: (row) => row.timeSpentMinutes,
      cell: (row) => (
        <span className="text-xs whitespace-nowrap tabular-nums">
          {t("timeSpent", {
            minutes: formatNumber(row.timeSpentMinutes, locale),
          })}
        </span>
      ),
    },
    {
      id: "submitted",
      header: t("tableSubmitted"),
      sortable: true,
      sortValue: (row) => new Date(row.submittedAt).getTime(),
      className: "min-w-[130px]",
      cell: (row) => (
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">
          {formatDateTime(row.submittedAt, locale)}
        </span>
      ),
    },
    {
      id: "status",
      header: t("tableStatus"),
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => (
        <StatusBadge status={row.status} group="submissionStatus" />
      ),
    },
    {
      id: "flags",
      header: t("tableFlags"),
      sortable: true,
      sortValue: (row) => row.flags.length,
      cell: (row) =>
        row.flags.length > 0 ? (
          <Badge variant="destructive" className="gap-1">
            <FlagIcon aria-hidden="true" />
            {formatNumber(row.flags.length, locale)}
          </Badge>
        ) : (
          <Badge variant="success" className="gap-1">
            {t("clean")}
          </Badge>
        ),
    },
    {
      id: "actions",
      header: t("tableActions"),
      align: "right",
      headerClassName: "w-24",
      cell: (row) => (
        <Button
          variant="outline"
          size="xs"
          className="h-7 gap-1.5"
          onClick={() => openReview(row.id)}
        >
          <EyeIcon aria-hidden="true" />
          {t("review")}
        </Button>
      ),
    },
  ];

  const rankingColumns: DataTableColumn<{ submission: Submission; rank: number }>[] =
    [
      {
        id: "rank",
        header: t("rank"),
        sortable: true,
        sortValue: (row) => row.rank,
        headerClassName: "w-16",
        cell: (row) => (
          <span
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
              row.rank === 1
                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                : row.rank === 2
                  ? "bg-slate-400/20 text-slate-700 dark:text-slate-200"
                  : row.rank === 3
                    ? "bg-orange-500/15 text-orange-700 dark:text-orange-300"
                    : "bg-muted text-muted-foreground",
            )}
          >
            {formatNumber(row.rank, locale)}
          </span>
        ),
      },
      {
        id: "student",
        header: t("student"),
        sortable: true,
        sortValue: (row) =>
          studentById.get(row.submission.studentId)?.name ??
          row.submission.studentId,
        className: "min-w-[180px]",
        cell: (row) => {
          const student = studentById.get(row.submission.studentId);
          return (
            <div className="space-y-0.5">
              <Link
                href={`/admin/students/${row.submission.studentId}`}
                className="text-sm font-medium outline-none hover:text-primary focus-visible:underline"
              >
                {student?.name ?? row.submission.studentId}
              </Link>
              <p className="text-[11px] text-muted-foreground">
                {student?.email}
              </p>
            </div>
          );
        },
      },
      {
        id: "exam",
        header: t("exam"),
        sortable: true,
        sortValue: (row) =>
          examById.get(row.submission.examId)?.title.en ??
          row.submission.examId,
        className: "min-w-[170px] max-w-[240px]",
        cell: (row) => {
          const exam = examById.get(row.submission.examId);
          return exam ? (
            <Link
              href={`/admin/exams/${exam.id}`}
              className="line-clamp-2 text-xs outline-none hover:text-primary focus-visible:underline"
            >
              {localized(exam.title, locale)}
            </Link>
          ) : (
            <span className="text-xs text-muted-foreground">
              {row.submission.examId}
            </span>
          );
        },
      },
      {
        id: "score",
        header: t("score"),
        sortable: true,
        sortValue: (row) => row.submission.score,
        align: "right",
        cell: (row) => (
          <span className="text-xs font-medium tabular-nums whitespace-nowrap">
            {t("scoreLabel", {
              score: formatNumber(row.submission.score, locale),
              total: formatNumber(row.submission.totalMarks, locale),
            })}
          </span>
        ),
      },
      {
        id: "percentage",
        header: t("percentage"),
        sortable: true,
        sortValue: (row) => row.submission.percentage,
        align: "right",
        cell: (row) => (
          <span className="text-xs font-semibold tabular-nums">
            {formatPercent(row.submission.percentage, locale)}
          </span>
        ),
      },
      {
        id: "submitted",
        header: t("submitted"),
        sortable: true,
        sortValue: (row) => new Date(row.submission.submittedAt).getTime(),
        cell: (row) => (
          <span className="text-[11px] whitespace-nowrap text-muted-foreground">
            {formatDateTime(row.submission.submittedAt, locale)}
          </span>
        ),
      },
      {
        id: "actions",
        header: t("tableActions"),
        align: "right",
        cell: (row) => (
          <Button
            variant="outline"
            size="xs"
            className="h-7 gap-1.5"
            onClick={() => openReview(row.submission.id)}
          >
            <EyeIcon aria-hidden="true" />
            {t("review")}
          </Button>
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
          >
            <DownloadIcon aria-hidden="true" />
            {t("export")}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("totalSubmissions")}
          value={formatNumber(stats.total, locale)}
          hint={t("totalSubmissionsHint")}
          icon={BadgeCheckIcon}
          accent="primary"
        />
        <StatCard
          label={t("autoEvaluated")}
          value={formatNumber(stats.evaluated, locale)}
          hint={t("autoEvaluatedHint")}
          icon={TrendingUpIcon}
          accent="emerald"
        />
        <StatCard
          label={t("avgScore")}
          value={formatPercent(stats.avgScore, locale)}
          hint={t("totalSubmissionsHint")}
          icon={TrendingUpIcon}
          accent="violet"
        />
        <StatCard
          label={t("flaggedSubmissions")}
          value={formatNumber(stats.flagged, locale)}
          hint={t("flaggedHint")}
          icon={ShieldAlertIcon}
          accent="amber"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabList
          value={tab}
          onChange={(value) => setTab(value as ResultsTab)}
          items={[
            {
              id: "submissions",
              label: t("submissionsTab"),
              count: filtered.length,
            },
            {
              id: "rankings",
              label: t("rankingsTab"),
            },
          ]}
        />
      </div>

      {tab === "submissions" ? (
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
              value={examId}
              onChange={setExamId}
              options={[
                { value: "all", label: t("allExams") },
                ...examsWithSubmissions.map((exam) => ({
                  value: exam.id,
                  label: localized(exam.title, locale),
                })),
              ]}
              ariaLabel={t("filterExam")}
              className="w-full sm:w-56"
            />
            <FilterSelect
              value={status}
              onChange={setStatus}
              options={[
                { value: "all", label: tCommon("allStatuses") },
                { value: "evaluated", label: tEnums("submissionStatus.evaluated") },
                { value: "pending", label: tEnums("submissionStatus.pending") },
                { value: "flagged", label: tEnums("submissionStatus.flagged") },
              ]}
              ariaLabel={t("filterStatus")}
              className="w-full sm:w-40"
            />
            <FilterSelect
              value={integrity}
              onChange={setIntegrity}
              options={[
                { value: "all", label: tCommon("allFlags") },
                { value: "flagged", label: t("flaggedOnly") },
                { value: "clean", label: t("cleanOnly") },
              ]}
              ariaLabel={t("filterFlag")}
              className="w-full sm:w-36"
            />
          </FilterBar>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel flush>
              <DataTable
                columns={submissionColumns}
                rows={pagination.pageItems}
                getRowId={(row) => row.id}
                caption={t("title")}
                emptyTitle={t("noResults")}
                emptyDescription={t("noResultsHint")}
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

            <div className="space-y-4">
              <Panel
                title={t("scoreDistribution")}
                description={t("scoreDistributionDesc")}
              >
                <BarChart
                  ariaLabel={t("scoreDistribution")}
                  labels={scoreBands.map((band) =>
                    tExamDetail(`scoreBands.${band.key}`),
                  )}
                  values={scoreBands.map((band) => band.count)}
                />
              </Panel>
              <Panel
                title={t("passRateByExam")}
                description={t("passRateByExamDesc")}
              >
                {passRateItems.length > 0 ? (
                  <HorizontalBars
                    items={passRateItems}
                    valueFormatter={(value) => formatPercent(value, locale)}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {tCommon("noData")}
                  </p>
                )}
              </Panel>
              <p className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
                {t("reviewNote")}
              </p>
            </div>
          </div>
        </>
      ) : null}

      {tab === "rankings" ? (
        <Panel
          flush
          title={t("rankingsTitle")}
          description={t("rankingsDesc")}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                value={rankingExamId}
                onChange={setRankingExamId}
                options={[
                  { value: "all", label: t("allExamsOption") },
                  ...examsWithSubmissions.map((exam) => ({
                    value: exam.id,
                    label: localized(exam.title, locale),
                  })),
                ]}
                ariaLabel={t("filterExam")}
                className="w-56"
              />
              <FilterSelect
                value={String(topN)}
                onChange={(value) => setTopN(Number(value))}
                options={[5, 10, 20].map((count) => ({
                  value: String(count),
                  label: t("topN", { count }),
                }))}
                ariaLabel={t("topPerformers")}
                className="w-28"
              />
            </div>
          }
        >
          <DataTable
            columns={rankingColumns}
            rows={ranked}
            getRowId={(row) => row.submission.id}
            caption={t("rankingsTitle")}
            initialSort={{ id: "rank", direction: "asc" }}
            emptyTitle={t("noRankings")}
            emptyDescription={t("noRankingsHint")}
          />
        </Panel>
      ) : null}

      <Dialog
        open={Boolean(activeSubmission)}
        onOpenChange={(open) => {
          if (!open) closeReview();
        }}
      >
        <DialogPopup className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("reviewTitle")}</DialogTitle>
            <DialogDescription>{t("reviewDesc")}</DialogDescription>
          </DialogHeader>

          {activeSubmission ? (
            <ReviewBody
              submission={activeSubmission}
              exam={examById.get(activeSubmission.examId)}
            />
          ) : null}

          <DialogFooter>
            {activeSubmission ? (
              <Link
                href={`/admin/students/${activeSubmission.studentId}`}
                className={cn(
                  "inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background px-3 text-xs font-medium shadow-xs transition-colors hover:bg-muted",
                )}
              >
                {t("viewStudent")}
              </Link>
            ) : null}
            <Button variant="outline" onClick={closeReview}>
              {t("close")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}

const ANSWER_LABEL_VARIANTS = {
  correct: "success",
  incorrect: "destructive",
  unanswered: "muted",
} as const;

function AnswerCard({
  answer,
  index,
}: {
  answer: SubmissionAnswer;
  index: number;
}) {
  const t = useTranslations("Admin.results");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const { questions } = useAdminStore();
  const question = questions.find((item) => item.id === answer.questionId);

  if (!question) {
    return (
      <li className="rounded-xl border border-border/70 p-3 text-xs text-muted-foreground">
        {t("answerKeyUnavailable")}
      </li>
    );
  }

  const state: keyof typeof ANSWER_LABEL_VARIANTS =
    answer.selectedOptionIds.length === 0
      ? "unanswered"
      : answer.correct
        ? "correct"
        : "incorrect";

  const studentAnswer = answer.selectedOptionIds
    .map((id) => question.options.find((option) => option.id === id))
    .filter((option): option is NonNullable<typeof option> => Boolean(option))
    .map((option) => localized(option.text, locale))
    .join(" · ");
  const correctAnswer = question.options
    .filter((option) => option.correct)
    .map((option) => localized(option.text, locale))
    .join(" · ");

  return (
    <li className="space-y-2.5 rounded-xl border border-border/70 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground tabular-nums">
          {index + 1}
        </span>
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {question.code}
        </span>
        <span className="text-[10px] text-muted-foreground">
          {tEnums(`questionType.${question.type}`)}
        </span>
        <Badge
          variant={ANSWER_LABEL_VARIANTS[state]}
          className="ms-auto"
        >
          {t(state)}
        </Badge>
      </div>
      <p className="text-xs leading-relaxed font-medium">
        {localized(question.prompt, locale)}
      </p>
      <dl className="grid gap-2 text-xs sm:grid-cols-2">
        <div className="rounded-lg bg-muted/35 px-2.5 py-2">
          <dt className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
            {t("studentAnswer")}
          </dt>
          <dd
            className={cn(
              "mt-0.5 leading-relaxed",
              state === "unanswered" && "text-muted-foreground italic",
            )}
          >
            {state === "unanswered"
              ? t("unanswered")
              : studentAnswer || "—"}
          </dd>
        </div>
        <div className="rounded-lg bg-emerald-500/5 px-2.5 py-2">
          <dt className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
            {t("correctAnswer")}
          </dt>
          <dd className="mt-0.5 leading-relaxed">
            {correctAnswer || t("answerKeyUnavailable")}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>{t("marksAwarded")}</span>
        <span className="font-medium text-foreground tabular-nums">
          {formatNumber(answer.marksAwarded, locale)} /{" "}
          {formatNumber(question.marks, locale)}
        </span>
      </div>
      {localized(question.explanation, locale) ? (
        <div className="rounded-lg border border-border/60 bg-background/60 px-2.5 py-2">
          <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
            {t("explanation")}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            {localized(question.explanation, locale)}
          </p>
        </div>
      ) : null}
    </li>
  );
}

function ReviewBody({
  submission,
  exam,
}: {
  submission: Submission;
  exam?: Exam;
}) {
  const t = useTranslations("Admin.results");
  const locale = useLocale();
  const { students } = useAdminStore();
  const student = students.find((item) => item.id === submission.studentId);
  const passed = exam
    ? submission.percentage >= exam.passMark
    : submission.percentage >= 50;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {t("studentPerformance")}
            </p>
            <p className="text-sm font-semibold">
              {student?.name ?? submission.studentId}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {student?.email}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl leading-none font-semibold tabular-nums">
              {formatPercent(submission.percentage, locale)}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
              {t("scoreLabel", {
                score: formatNumber(submission.score, locale),
                total: formatNumber(submission.totalMarks, locale),
              })}
            </p>
            <Badge
              variant={passed ? "success" : "destructive"}
              className="mt-1.5"
            >
              {passed ? t("passed") : t("failed")}
            </Badge>
          </div>
        </div>
        <dl className="mt-3 grid gap-x-4 gap-y-1.5 border-t border-border/60 pt-3 text-xs sm:grid-cols-2">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">{t("examInfo")}</dt>
            <dd className="truncate text-right font-medium">
              {exam ? localized(exam.title, locale) : submission.examId}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">{t("submissionId")}</dt>
            <dd className="font-mono text-[11px]">{submission.id}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">{t("submittedInfo")}</dt>
            <dd className="text-right">
              {formatDateTime(submission.submittedAt, locale)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">{t("tableTime")}</dt>
            <dd>
              {t("timeSpent", {
                minutes: formatNumber(submission.timeSpentMinutes, locale),
              })}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">{t("rank")}</dt>
            <dd>{t("rankLabel", { rank: submission.rank })}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">{t("tableStatus")}</dt>
            <dd>
              <StatusBadge
                status={submission.status}
                group="submissionStatus"
              />
            </dd>
          </div>
        </dl>
      </div>

      {submission.flags.length > 0 ? (
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
            <ShieldAlertIcon aria-hidden="true" className="size-3.5" />
            {t("flagReason")}
          </p>
          <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-destructive/90">
            {submission.flags.map((flag) => (
              <li key={flag} className="flex items-start gap-1.5">
                <span aria-hidden="true">•</span>
                {flag}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="flex items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
          {t("noFlags")}
        </p>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">{t("answerReview")}</h3>
          <Badge variant="muted">
            {formatNumber(submission.answers.length, locale)}
          </Badge>
        </div>
        {submission.answers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border/70 px-3 py-6 text-center text-xs text-muted-foreground">
            {t("noAnswers")}
          </p>
        ) : (
          <ol className="space-y-2">
            {submission.answers.map((answer, index) => (
              <AnswerCard
                key={`${answer.questionId}-${index}`}
                answer={answer}
                index={index}
              />
            ))}
          </ol>
        )}
        <p className="rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {t("manualEvaluationHint")}
        </p>
      </div>
    </div>
  );
}
