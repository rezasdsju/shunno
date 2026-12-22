"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRightIcon,
  BookOpenIcon,
  ClipboardCheckIcon,
  FileQuestionIcon,
  FlagIcon,
  GraduationCapIcon,
  MegaphoneIcon,
  PlusIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
  UserCogIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import {
  AreaChart,
  DonutChart,
  HorizontalBars,
} from "@/components/admin/ui/charts";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { EmptyState, PageSkeleton } from "@/components/admin/ui/states";
import { SeverityBadge, StatusBadge } from "@/components/admin/ui/status-badge";
import { TimeAgo } from "@/components/admin/ui/time-ago";
import { buttonVariants } from "@/components/ui/button";
import {
  formatDate,
  formatNumber,
  formatPercent,
  localized,
} from "@/lib/admin/format";
import { REFERENCE_NOW } from "@/lib/admin/seed";
import { useAdminStore } from "@/lib/admin/store";
import type { ActivityKind } from "@/lib/admin/types";

const ACTIVITY_ICONS: Record<ActivityKind, LucideIcon> = {
  question: FileQuestionIcon,
  exam: ClipboardCheckIcon,
  student: UsersIcon,
  material: BookOpenIcon,
  report: FlagIcon,
  announcement: MegaphoneIcon,
  team: UserCogIcon,
};

const QUICK_ACTION_ICONS: LucideIcon[] = [
  PlusIcon,
  ClipboardCheckIcon,
  MegaphoneIcon,
  BookOpenIcon,
];

export default function AdminOverviewPage() {
  const t = useTranslations("Admin.overview");
  const tCommon = useTranslations("Admin.common");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const store = useAdminStore();
  const {
    hydrated,
    students,
    questions,
    exams,
    materials,
    reports,
    attempts,
    submissions,
    activities,
    alerts,
    registrations,
    participation,
    engagement,
  } = store;

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const referenceTime = new Date(REFERENCE_NOW).getTime();
  const monthAgo = referenceTime - 30 * 86_400_000;

  const publishedQuestions = questions.filter(
    (question) => question.status === "published",
  ).length;
  const questionsInReview = questions.filter(
    (question) => question.status === "review",
  ).length;
  const liveExams = exams.filter((exam) => exam.status === "live");
  const scheduledExams = exams.filter((exam) => exam.status === "scheduled");
  const publishedMaterials = materials.filter(
    (material) => material.status === "published",
  ).length;
  const openReports = reports.filter(
    (report) => report.status === "open" || report.status === "in_review",
  ).length;
  const flaggedAttempts = attempts.filter(
    (attempt) => attempt.integrity === "flagged",
  ).length;
  const attentionCount = openReports + questionsInReview + flaggedAttempts;

  const activeStudents = students.filter(
    (student) => new Date(student.lastActive).getTime() >= monthAgo,
  ).length;

  const scoredExams = exams.filter((exam) => exam.submitted > 0);
  const avgPassRate =
    scoredExams.length > 0
      ? Math.round(
          scoredExams.reduce((sum, exam) => sum + exam.passRate, 0) /
            scoredExams.length,
        )
      : 0;
  const evaluatedSubmissions = submissions.filter(
    (submission) => submission.status === "evaluated",
  ).length;

  const difficultyCounts = {
    easy: questions.filter((question) => question.difficulty === "easy").length,
    medium: questions.filter((question) => question.difficulty === "medium").length,
    hard: questions.filter((question) => question.difficulty === "hard").length,
  };
  const difficultySegments = [
    {
      label: tEnums("difficulty.easy"),
      value: difficultyCounts.easy,
      color: "#10b981",
    },
    {
      label: tEnums("difficulty.medium"),
      value: difficultyCounts.medium,
      color: "#f59e0b",
    },
    {
      label: tEnums("difficulty.hard"),
      value: difficultyCounts.hard,
      color: "#ef4444",
    },
  ];

  const registrationLabels = registrations.map((point) =>
    formatDate(point.date, locale, { month: "short" }),
  );
  const participationLabels = participation.map((point) =>
    formatDate(point.date, locale, { month: "short" }),
  );

  const quickActions = [
    {
      key: "quickNewQuestion",
      href: "/admin/questions/new",
      icon: QUICK_ACTION_ICONS[0],
    },
    {
      key: "quickNewExam",
      href: "/admin/exams/new",
      icon: QUICK_ACTION_ICONS[1],
    },
    {
      key: "quickNewAnnouncement",
      href: "/admin/announcements?create=1",
      icon: QUICK_ACTION_ICONS[2],
    },
    {
      key: "quickNewMaterial",
      href: "/admin/materials?create=1",
      icon: QUICK_ACTION_ICONS[3],
    },
  ] as const;

  const upcomingExams = [...liveExams, ...scheduledExams].slice(0, 5);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <Link
            href="/admin/analytics"
            className={buttonVariants({ variant: "outline", size: "sm", className: "h-9 gap-1.5" })}
          >
            {tCommon("viewAll")}
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        }
      />

      {attentionCount > 0 ? (
        <section className="relative overflow-hidden rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/[0.10] via-card to-card p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <TriangleAlertIcon aria-hidden="true" className="size-5" />
              </span>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold tracking-tight">
                  {t("attentionTitle", { count: attentionCount })}
                </h2>
                <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
                  {t("attentionDesc")}
                </p>
                <dl className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <dt className="text-muted-foreground">{t("openReports")}</dt>
                    <dd className="font-semibold tabular-nums">{formatNumber(openReports, locale)}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt className="text-muted-foreground">{t("questionsInReview")}</dt>
                    <dd className="font-semibold tabular-nums">{formatNumber(questionsInReview, locale)}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt className="text-muted-foreground">{t("integrityFlags")}</dt>
                    <dd className="font-semibold tabular-nums">{formatNumber(flaggedAttempts, locale)}</dd>
                  </div>
                </dl>
              </div>
            </div>
            <Link
              href="/admin/moderation"
              className={buttonVariants({ size: "sm", className: "h-9 shrink-0 gap-1.5" })}
            >
              {t("reviewNow")}
              <ArrowRightIcon aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label={t("statStudents")}
          value={formatNumber(students.length, locale)}
          hint={t("statStudentsHint", { count: formatNumber(activeStudents, locale) })}
          icon={GraduationCapIcon}
          accent="primary"
          trend={registrations.map((point) => point.value)}
        />
        <StatCard
          label={t("statQuestions")}
          value={formatNumber(publishedQuestions, locale)}
          hint={t("statQuestionsHint", { count: formatNumber(questions.length, locale) })}
          icon={FileQuestionIcon}
          accent="violet"
        />
        <StatCard
          label={t("statLiveExams")}
          value={formatNumber(liveExams.length, locale)}
          hint={t("statLiveExamsHint", { count: formatNumber(scheduledExams.length, locale) })}
          icon={ClipboardCheckIcon}
          accent="emerald"
        />
        <StatCard
          label={t("statMaterials")}
          value={formatNumber(materials.length, locale)}
          hint={t("statMaterialsHint", { count: formatNumber(publishedMaterials, locale) })}
          icon={BookOpenIcon}
          accent="sky"
        />
        <StatCard
          label={t("statPassRate")}
          value={formatPercent(avgPassRate, locale)}
          hint={t("statPassRateHint")}
          icon={ShieldCheckIcon}
          accent="emerald"
          trend={scoredExams.map((exam) => exam.passRate)}
        />
        <StatCard
          label={t("statAttempts")}
          value={formatNumber(attempts.length, locale)}
          hint={t("statAttemptsHint", { count: formatNumber(evaluatedSubmissions, locale) })}
          icon={UsersIcon}
          accent="amber"
          trend={participation.map((point) => point.value)}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={t("registrationTitle")}
          description={t("registrationDesc")}
        >
          <AreaChart
            ariaLabel={t("registrationTitle")}
            labels={registrationLabels}
            series={[
              {
                name: t("registrationSeries"),
                values: registrations.map((point) => point.value),
                color: "primary",
              },
              {
                name: t("activeSeries"),
                values: registrations.map((point) => point.secondary ?? 0),
                color: "emerald",
              },
            ]}
          />
        </Panel>
        <Panel title={t("difficultyMixTitle")} description={t("difficultyMixDesc")}>
          <DonutChart
            ariaLabel={t("difficultyMixTitle")}
            centerValue={formatNumber(questions.length, locale)}
            centerLabel={t("difficultyCenter")}
            segments={difficultySegments}
            className="pt-2"
          />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={t("examAnalyticsTitle")}
          description={t("examAnalyticsDesc")}
        >
          <AreaChart
            ariaLabel={t("examAnalyticsTitle")}
            labels={participationLabels}
            series={[
              {
                name: t("attemptsSeries"),
                values: participation.map((point) => point.value),
                color: "sky",
              },
              {
                name: t("passedSeries"),
                values: participation.map((point) => point.secondary ?? 0),
                color: "emerald",
              },
            ]}
          />
        </Panel>
        <Panel title={t("quickActionsTitle")} description={t("quickActionsDesc")}>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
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

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={t("liveExamsTitle")}
          description={t("liveExamsDesc")}
        >
          {upcomingExams.length === 0 ? (
            <EmptyState
              icon={ClipboardCheckIcon}
              title={t("noLiveExams")}
              description={t("noLiveExamsHint")}
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {upcomingExams.map((exam) => (
                <li
                  key={exam.id}
                  className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/exams/${exam.id}`}
                        className="truncate text-sm font-medium outline-none hover:text-primary focus-visible:underline"
                      >
                        {localized(exam.title, locale)}
                      </Link>
                      <StatusBadge status={exam.status} group="examStatus" />
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {tEnums(`examType.${exam.type}`)} ·{" "}
                      {formatNumber(exam.participants, locale)}{" "}
                      {t("participantsLabel")} · {formatNumber(exam.submitted, locale)}{" "}
                      {t("submitted")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums">
                        {formatPercent(exam.passRate, locale)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {tCommon("passRate")}
                      </p>
                    </div>
                    <Link
                      href={`/admin/exams/${exam.id}`}
                      aria-label={`${t("viewExam")} — ${localized(exam.title, locale)}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "icon-sm",
                        className: "size-8",
                      })}
                    >
                      <ArrowRightIcon aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t("alertsTitle")} description={t("alertsDesc")}>
          {alerts.length === 0 ? (
            <EmptyState
              icon={ShieldCheckIcon}
              title={t("noAlerts")}
              description={t("noAlertsHint")}
            />
          ) : (
            <ul className="space-y-2.5">
              {alerts.slice(0, 4).map((alert) => (
                <li key={alert.id}>
                  <Link
                    href={alert.href}
                    className="block rounded-xl border border-border/70 bg-background/60 p-3 outline-none transition-colors hover:border-primary/25 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs leading-snug font-medium">
                        {localized(alert.title, locale)}
                      </p>
                      <SeverityBadge severity={alert.severity} />
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      {localized(alert.description, locale)}
                    </p>
                    <TimeAgo
                      value={alert.time}
                      className="mt-1.5 block text-[10px] text-muted-foreground/80"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={t("activityTitle")}
          description={t("activityDesc")}
        >
          {activities.length === 0 ? (
            <EmptyState
              icon={FileQuestionIcon}
              title={t("noActivity")}
              description={t("noActivityHint")}
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {activities.slice(0, 6).map((activity) => {
                const Icon = ACTIVITY_ICONS[activity.kind];
                const content = (
                  <div className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs leading-snug font-medium">
                        {localized(activity.title, locale)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {activity.actor} · <TimeAgo value={activity.timestamp} />
                      </p>
                    </div>
                  </div>
                );
                return (
                  <li key={activity.id}>
                    {activity.href ? (
                      <Link
                        href={activity.href}
                        className="block rounded-lg outline-none hover:bg-muted/30 focus-visible:bg-muted/40"
                      >
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title={t("topSubjectsTitle")} description={t("topSubjectsDesc")}>
          <HorizontalBars
            items={engagement.map((item) => ({
              id: item.id,
              label: localized(item.label, locale),
              value: item.value,
              secondary: item.secondary,
            }))}
            primaryLabel={tCommon("views")}
            secondaryLabel={tCommon("attempts")}
            valueFormatter={(value) => formatNumber(value, locale)}
          />
        </Panel>
      </div>
    </div>
  );
}
