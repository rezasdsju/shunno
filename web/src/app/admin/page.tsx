"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CircleAlertIcon,
  ClipboardCheckIcon,
  FileQuestionIcon,
  GraduationCapIcon,
  LayersIcon,
  PencilLineIcon,
  PlusIcon,
  RefreshCwIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react";
import { DonutChart } from "@/components/admin/ui/charts";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { EmptyState, PageSkeleton } from "@/components/admin/ui/states";
import {
  DifficultyBadge,
  StatusBadge,
} from "@/components/admin/ui/status-badge";
import { TimeAgo } from "@/components/admin/ui/time-ago";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AdminOverview } from "@/lib/api/types";
import {
  formatNumber,
  formatPercent,
} from "@/lib/admin/format";
import { fetchAdminOverview } from "@/lib/dashboard-api";

const QUICK_ACTION_ICONS: LucideIcon[] = [
  PlusIcon,
  FileQuestionIcon,
  GraduationCapIcon,
  UserRoundIcon,
];

function toDifficulty(value: string): "easy" | "medium" | "hard" {
  return value === "easy" || value === "hard" ? value : "medium";
}

export default function AdminOverviewPage() {
  const t = useTranslations("Admin.overview");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchAdminOverview()
      .then((result) => {
        if (cancelled) {
          return;
        }
        setOverview(result);
        setStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setOverview(null);
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = () => {
    setStatus("loading");
    setReloadKey((key) => key + 1);
  };

  if (status === "loading" && !overview) {
    return <PageSkeleton />;
  }

  if (!overview) {
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow={t("eyebrow")}
          title={t("title")}
          description={t("description")}
        />
        <Panel>
          <EmptyState
            icon={CircleAlertIcon}
            title={t("loadErrorTitle")}
            description={t("loadErrorDesc")}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={retry}
              >
                <RefreshCwIcon aria-hidden="true" className="size-3.5" />
                {tActions("retry")}
              </Button>
            }
          />
        </Panel>
      </div>
    );
  }

  const { counts } = overview;
  const totalQuestions = counts.questions.total;
  const pendingQuestions =
    counts.questions.draft + counts.questions.review;
  const difficultySegments = [
    {
      label: tEnums("difficulty.easy"),
      value: overview.difficultyMix.easy,
      color: "#10b981",
    },
    {
      label: tEnums("difficulty.medium"),
      value: overview.difficultyMix.medium,
      color: "#f59e0b",
    },
    {
      label: tEnums("difficulty.hard"),
      value: overview.difficultyMix.hard,
      color: "#ef4444",
    },
  ];
  const maxSubjectCount = Math.max(
    ...overview.topSubjects.map((subject) => subject.questionCount),
    1,
  );
  const quickActions = [
    {
      key: "quickNewQuestion",
      href: "/admin/questions/new",
      icon: QUICK_ACTION_ICONS[0],
    },
    {
      key: "quickManageQuestions",
      href: "/admin/questions",
      icon: QUICK_ACTION_ICONS[1],
    },
    {
      key: "quickAcademics",
      href: "/admin/academics",
      icon: QUICK_ACTION_ICONS[2],
    },
    {
      key: "quickProfile",
      href: "/admin/profile",
      icon: QUICK_ACTION_ICONS[3],
    },
  ] as const;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <Link
            href="/admin/questions"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "h-9 gap-1.5",
            })}
          >
            {t("manageQuestions")}
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label={t("statStudents")}
          value={formatNumber(counts.students, locale)}
          hint={t("statAdminsHint", {
            count: formatNumber(counts.admins, locale),
          })}
          icon={GraduationCapIcon}
          accent="primary"
        />
        <StatCard
          label={t("statQuestions")}
          value={formatNumber(counts.questions.published, locale)}
          hint={t("statQuestionsHint", {
            count: formatNumber(totalQuestions, locale),
          })}
          icon={FileQuestionIcon}
          accent="violet"
        />
        <StatCard
          label={t("statSubjects")}
          value={formatNumber(counts.subjects, locale)}
          hint={t("statSubjectsHint", {
            count: formatNumber(counts.chapters, locale),
          })}
          icon={BookOpenIcon}
          accent="sky"
        />
        <StatCard
          label={t("statExamSessions")}
          value={formatNumber(counts.examSessions.submitted, locale)}
          hint={t("statExamSessionsHint", {
            count: formatNumber(counts.examSessions.total, locale),
          })}
          icon={ClipboardCheckIcon}
          accent="emerald"
        />
        <StatCard
          label={t("statDraftReview")}
          value={formatNumber(pendingQuestions, locale)}
          hint={t("statDraftReviewHint", {
            count: formatNumber(counts.questions.archived, locale),
          })}
          icon={PencilLineIcon}
          accent="amber"
        />
        <StatCard
          label={t("statClasses")}
          value={formatNumber(counts.classes, locale)}
          hint={t("statClassesHint", {
            count: formatNumber(counts.subjects, locale),
          })}
          icon={LayersIcon}
          accent="primary"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={t("recentQuestionsTitle")}
          description={t("recentQuestionsDesc")}
        >
          {overview.recentQuestions.length === 0 ? (
            <EmptyState
              icon={FileQuestionIcon}
              title={t("noRecentQuestions")}
              description={t("noRecentQuestionsHint")}
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {overview.recentQuestions.map((question) => (
                <li
                  key={question.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <Link
                      href={`/admin/questions/${question.id}`}
                      className="line-clamp-2 text-sm leading-snug font-medium outline-none hover:text-primary focus-visible:underline"
                    >
                      {question.question}
                    </Link>
                    <p className="text-[11px] text-muted-foreground">
                      {[question.subjectName, question.chapterName]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <DifficultyBadge
                      difficulty={toDifficulty(question.difficulty)}
                    />
                    <StatusBadge
                      status={question.status}
                      group="questionStatus"
                    />
                    {question.updatedAt ? (
                      <TimeAgo
                        value={question.updatedAt}
                        className="text-[10px] text-muted-foreground/80"
                      />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel
          title={t("difficultyMixTitle")}
          description={t("difficultyMixDesc")}
        >
          <DonutChart
            ariaLabel={t("difficultyMixTitle")}
            centerValue={formatNumber(totalQuestions, locale)}
            centerLabel={t("difficultyCenter")}
            segments={difficultySegments}
            className="pt-2"
          />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={t("recentSubmissionsTitle")}
          description={t("recentSubmissionsDesc")}
        >
          {overview.recentSubmissions.length === 0 ? (
            <EmptyState
              icon={ClipboardCheckIcon}
              title={t("noSubmissions")}
              description={t("noSubmissionsHint")}
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {overview.recentSubmissions.map((submission) => (
                <li
                  key={submission.sessionId}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium">
                      {submission.ownerName ?? t("anonymousStudent")}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                      <TimeAgo value={submission.submittedAt} />
                      <span aria-hidden="true">·</span>
                      <span>
                        {t("submissionScore", {
                          score: submission.score,
                          total: submission.totalMarks,
                          correct: submission.correctCount,
                          totalCount: submission.totalCount,
                        })}
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatPercent(submission.percent, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel
          title={t("topSubjectsTitle")}
          description={t("topSubjectsDesc")}
        >
          {overview.topSubjects.length === 0 ? (
            <EmptyState
              icon={BookOpenIcon}
              title={t("noTopSubjects")}
              description={t("noTopSubjectsHint")}
            />
          ) : (
            <ol className="space-y-3.5">
              {overview.topSubjects.map((subject, index) => {
                const width = Math.round(
                  (subject.questionCount / maxSubjectCount) * 100,
                );
                return (
                  <li key={subject.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-muted text-[10px] font-semibold text-muted-foreground tabular-nums">
                          {formatNumber(index + 1, locale)}
                        </span>
                        <span className="truncate font-medium">
                          {subject.name}
                        </span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {subject.code}
                        </span>
                      </span>
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        {t("subjectQuestionCount", {
                          count: subject.questionCount,
                        })}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.max(width, 4)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
      </div>

      <Panel title={t("quickActionsTitle")} description={t("quickActionsDesc")}>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => (
            <Link
              key={action.key}
              href={action.href}
              className="group flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 p-3 text-left transition-colors outline-none hover:border-primary/30 hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <action.icon aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0 flex-1 text-xs leading-snug font-medium">
                {t(action.key)}
              </span>
              <ArrowRightIcon
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
              />
            </Link>
          ))}
        </div>
      </Panel>
    </div>
  );
}
