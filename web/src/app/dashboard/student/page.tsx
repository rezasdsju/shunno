"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  AwardIcon,
  CircleAlertIcon,
  ClipboardCheckIcon,
  Clock3Icon,
  GraduationCapIcon,
  HomeIcon,
  ListChecksIcon,
  PenLineIcon,
  RefreshCwIcon,
  SettingsIcon,
  TargetIcon,
  TrendingUpIcon,
  TrophyIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { StatCard } from "@/components/admin/ui/stat-card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/student/ui/empty-state";
import { PageHeader } from "@/components/student/ui/page-header";
import { StatusBadge } from "@/components/student/ui/status-badge";
import type { ProfileView, StudentExamStats } from "@/lib/api/types";
import { authClient } from "@/lib/auth-client";
import { fetchProfile, fetchStudentExamStats } from "@/lib/dashboard-api";
import {
  formatDate,
  formatNumber,
  formatPercent,
} from "@/lib/student/format";
import { cn } from "@/lib/utils";

type LoadStatus = "loading" | "ready" | "error";

function scoreTone(percent: number): "success" | "warning" | "danger" {
  if (percent >= 80) {
    return "success";
  }
  if (percent >= 50) {
    return "warning";
  }
  return "danger";
}

function accuracyIndicator(percent: number): string {
  if (percent >= 80) {
    return "bg-emerald-500";
  }
  if (percent >= 50) {
    return "bg-amber-500";
  }
  return "bg-destructive";
}

function formatDuration(
  totalSeconds: number,
  locale: string,
  labels: {
    minutes: string;
    seconds: string;
    minutesSeconds: string;
  },
): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;

  if (minutes === 0) {
    return labels.seconds.replace(
      "{seconds}",
      formatNumber(seconds, locale),
    );
  }
  if (seconds === 0) {
    return labels.minutes.replace(
      "{minutes}",
      formatNumber(minutes, locale),
    );
  }
  return labels.minutesSeconds
    .replace("{minutes}", formatNumber(minutes, locale))
    .replace("{seconds}", formatNumber(seconds, locale));
}

export default function DashboardOverviewPage() {
  const locale = useLocale();
  const t = useTranslations("Student.overview");
  const tNav = useTranslations("Student.nav");
  const { data: session } = authClient.useSession();

  const [status, setStatus] = useState<LoadStatus>("loading");
  const [stats, setStats] = useState<StudentExamStats | null>(null);
  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetchStudentExamStats()
      .then((result) => {
        if (cancelled) {
          return;
        }
        setStats(result);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
        }
      });

    fetchProfile()
      .then((result) => {
        if (!cancelled) {
          setProfile(result);
        }
      })
      .catch(() => {
        // Profile details are optional here; session identity is the fallback.
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const displayName = profile?.name || session?.user?.name || "";
  const className = profile?.className ?? null;

  const retry = () => {
    setStatus("loading");
    setReloadKey((current) => current + 1);
  };

  const overview = stats?.overview;
  const attempts = stats?.recentAttempts ?? [];
  const bySubject = stats?.bySubject ?? [];
  const ranking = stats?.ranking;

  const durationLabels = {
    minutes: t("recentAttempts.durationMinutes"),
    seconds: t("recentAttempts.durationSeconds"),
    minutesSeconds: t("recentAttempts.durationMinutesSeconds"),
  };

  const quickActions: Array<{
    href: string;
    label: string;
    description: string;
    icon: LucideIcon;
  }> = [
    {
      href: "/question-bank",
      label: t("quickActions.questionBank"),
      description: t("quickActions.questionBankHint"),
      icon: ListChecksIcon,
    },
    {
      href: "/practice",
      label: t("quickActions.practice"),
      description: t("quickActions.practiceHint"),
      icon: PenLineIcon,
    },
    {
      href: "/examinations",
      label: t("quickActions.exams"),
      description: t("quickActions.examsHint"),
      icon: GraduationCapIcon,
    },
    {
      href: "/dashboard/student/profile",
      label: t("quickActions.profile"),
      description: t("quickActions.profileHint"),
      icon: SettingsIcon,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tNav("overview")}
        title={
          displayName
            ? t("welcome", { name: displayName })
            : t("welcomeFallback")
        }
        description={
          className
            ? t("subtitleWithClass", { className })
            : t("subtitle")
        }
        actions={
          <>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-2 rounded-xl",
              )}
            >
              <HomeIcon aria-hidden="true" className="size-4" />
              {t("backHome")}
            </Link>
            <Link
              href="/dashboard/student/profile"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-2 rounded-xl",
              )}
            >
              <UserRoundIcon aria-hidden="true" className="size-4" />
              {t("viewProfile")}
            </Link>
          </>
        }
      />

      {status === "loading" ? (
        <div role="status" aria-live="polite" className="space-y-4">
          <span className="sr-only">{t("loading")}</span>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-xl" />
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <Skeleton className="h-72 rounded-xl xl:col-span-2" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : status === "error" ? (
        <Card className="border-destructive/25">
          <CardContent className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="bg-destructive/10 text-destructive flex size-11 items-center justify-center rounded-2xl">
              <CircleAlertIcon aria-hidden="true" className="size-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-base font-semibold">
                {t("loadErrorTitle")}
              </h2>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
                {t("loadErrorDescription")}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retry}
              className="gap-2 rounded-full"
            >
              <RefreshCwIcon aria-hidden="true" className="size-3.5" />
              {t("retry")}
            </Button>
          </CardContent>
        </Card>
      ) : overview && ranking ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t("stats.examsTaken")}
              value={formatNumber(overview.examsTaken, locale)}
              hint={
                overview.examsTaken > 0
                  ? t("stats.examsTakenHint", {
                      correct: formatNumber(overview.correctAnswers, locale),
                      total: formatNumber(overview.totalQuestions, locale),
                    })
                  : t("stats.noExamsHint")
              }
              icon={ClipboardCheckIcon}
              accent="primary"
            />
            <StatCard
              label={t("stats.averageScore")}
              value={formatPercent(overview.averagePercent)}
              hint={
                overview.examsTaken > 0
                  ? t("stats.marksHint", {
                      score: formatNumber(overview.totalScore, locale),
                      total: formatNumber(overview.totalMarks, locale),
                    })
                  : t("stats.noExamsHint")
              }
              icon={TrendingUpIcon}
              accent="emerald"
            />
            <StatCard
              label={t("stats.bestScore")}
              value={formatPercent(overview.bestPercent)}
              hint={t("stats.bestScoreHint")}
              icon={AwardIcon}
              accent="amber"
            />
            <StatCard
              label={t("stats.accuracy")}
              value={formatPercent(overview.accuracyPercent)}
              hint={t("stats.accuracyHint", {
                correct: formatNumber(overview.correctAnswers, locale),
                total: formatNumber(overview.totalQuestions, locale),
              })}
              icon={TargetIcon}
              accent="sky"
            />
          </div>

          {overview.examsTaken === 0 ? (
            <Card className="border-dashed border-primary/25 bg-primary/[0.03]">
              <CardContent className="flex flex-col items-center gap-3 px-6 py-8 text-center">
                <span className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-2xl">
                  <GraduationCapIcon
                    aria-hidden="true"
                    className="size-5"
                  />
                </span>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold">
                    {t("empty.title")}
                  </h2>
                  <p className="mx-auto max-w-lg text-sm leading-relaxed text-muted-foreground">
                    {t("empty.description")}
                  </p>
                </div>
                <Link
                  href="/examinations"
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "gap-2 rounded-full",
                  )}
                >
                  {t("empty.cta")}
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="size-3.5"
                  />
                </Link>
              </CardContent>
            </Card>
          ) : null}

          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader className="pb-4">
                <CardTitle className="text-base">
                  {t("recentAttempts.title")}
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {t("recentAttempts.subtitle")}
                </p>
              </CardHeader>
              <CardContent>
                {attempts.length === 0 ? (
                  <EmptyState
                    icon={ClipboardCheckIcon}
                    title={t("recentAttempts.empty")}
                    description={t("empty.description")}
                    className="py-8"
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {attempts.map((attempt) => (
                      <li key={attempt.sessionId}>
                        <Link
                          href={`/examinations/${attempt.sessionId}`}
                          className="group block rounded-xl border border-border/70 p-4 transition-colors hover:border-primary/30 hover:bg-primary/[0.03]"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <p className="truncate text-sm font-medium">
                                {attempt.subjectName ??
                                  t("recentAttempts.generalSubject")}
                              </p>
                              <p className="line-clamp-1 text-xs text-muted-foreground">
                                {attempt.chapterNames.length > 0
                                  ? attempt.chapterNames.join(", ")
                                  : t("recentAttempts.noChapter")}
                              </p>
                            </div>
                            <StatusBadge tone={scoreTone(attempt.percent)}>
                              {formatPercent(attempt.percent)}
                            </StatusBadge>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <TrophyIcon
                                aria-hidden="true"
                                className="size-3"
                              />
                              {formatNumber(attempt.score, locale)}/
                              {formatNumber(attempt.totalMarks, locale)}{" "}
                              {t("recentAttempts.marksUnit")}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <TargetIcon
                                aria-hidden="true"
                                className="size-3"
                              />
                              {t("recentAttempts.questions", {
                                correct: formatNumber(
                                  attempt.correctCount,
                                  locale,
                                ),
                                total: formatNumber(
                                  attempt.totalCount,
                                  locale,
                                ),
                              })}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock3Icon
                                aria-hidden="true"
                                className="size-3"
                              />
                              {formatDuration(
                                attempt.timeSpentSeconds,
                                locale,
                                durationLabels,
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <ClipboardCheckIcon
                                aria-hidden="true"
                                className="size-3"
                              />
                              {formatDate(attempt.submittedAt, locale)}
                            </span>
                            <span className="ml-auto inline-flex items-center gap-1 font-semibold text-primary group-hover:underline">
                              {t("recentAttempts.review")}
                              <ArrowRightIcon
                                aria-hidden="true"
                                className="size-3 transition-transform group-hover:translate-x-0.5"
                              />
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">
                      {t("ranking.title")}
                    </CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t("ranking.subtitle")}
                    </p>
                  </div>
                  <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-xl">
                    <TrophyIcon
                      aria-hidden="true"
                      className="size-4"
                    />
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-xl border border-border/70 bg-muted/30 p-4">
                  {ranking.rank !== null ? (
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                          {t("ranking.yourRank")}
                        </p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums">
                          #{formatNumber(ranking.rank, locale)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t("ranking.ofStudents", {
                            count: formatNumber(
                              ranking.totalStudents,
                              locale,
                            ),
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                          {t("ranking.averageScore")}
                        </p>
                        <p className="mt-1 text-lg font-semibold tabular-nums">
                          {formatPercent(ranking.averagePercent ?? 0)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {t("ranking.unranked")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("ranking.noAttempts")}
                      </p>
                    </div>
                  )}
                </div>

                {ranking.leaderboard.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    {t("ranking.leaderboardEmpty")}
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {t("ranking.leaderboardTitle")}
                    </p>
                    <ul className="space-y-1.5">
                      {ranking.leaderboard.map((entry, index) => (
                        <li
                          key={`${entry.rank}-${entry.displayName}-${index}`}
                          className={cn(
                            "flex items-center gap-3 rounded-lg border border-transparent px-2.5 py-2",
                            entry.isCurrentUser &&
                              "border-primary/25 bg-primary/[0.06]",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
                              entry.rank === 1
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                : entry.rank === 2
                                  ? "bg-slate-400/20 text-slate-600 dark:text-slate-300"
                                  : entry.rank === 3
                                    ? "bg-orange-500/15 text-orange-700 dark:text-orange-300"
                                    : "bg-muted text-muted-foreground",
                            )}
                          >
                            {formatNumber(entry.rank, locale)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {entry.displayName}
                              {entry.isCurrentUser ? (
                                <span className="ml-1.5 text-[10px] font-semibold text-primary">
                                  ({t("ranking.you")})
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {t("ranking.examsCount", {
                                count: formatNumber(
                                  entry.examsTaken,
                                  locale,
                                ),
                              })}
                            </p>
                          </div>
                          <span className="text-sm font-semibold tabular-nums">
                            {formatPercent(entry.averagePercent)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">
                {t("bySubject.title")}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {t("bySubject.subtitle")}
              </p>
            </CardHeader>
            <CardContent>
              {bySubject.length === 0 ? (
                <EmptyState
                  icon={TrendingUpIcon}
                  title={t("bySubject.empty")}
                  className="py-8"
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {bySubject.map((subject) => (
                    <div
                      key={subject.subjectName}
                      className="space-y-2 rounded-xl border border-border/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {subject.subjectName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {t("bySubject.attempts", {
                              count: formatNumber(
                                subject.attempts,
                                locale,
                              ),
                            })}{" "}
                            ·{" "}
                            {t("bySubject.questions", {
                              correct: formatNumber(
                                subject.correctCount,
                                locale,
                              ),
                              total: formatNumber(
                                subject.totalCount,
                                locale,
                              ),
                            })}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold tabular-nums">
                          {formatPercent(subject.accuracyPercent)}
                        </span>
                      </div>
                      <Progress
                        value={Math.max(
                          0,
                          Math.min(100, subject.accuracyPercent),
                        )}
                        indicatorClassName={accuracyIndicator(
                          subject.accuracyPercent,
                        )}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">
            {t("quickActions.title")}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 p-3 transition-colors hover:border-primary/30 hover:bg-primary/[0.04]"
              >
                <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {action.label}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {action.description}
                  </span>
                </span>
                <ArrowRightIcon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </Link>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
