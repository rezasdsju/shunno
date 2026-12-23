"use client";

import Link from "next/link";
import {
  BookmarkIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  HelpCircleIcon,
  LibraryBigIcon,
  PenLineIcon,
  SettingsIcon,
  TrophyIcon,
  TrendingUpIcon,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { StatCard } from "@/components/admin/ui/stat-card";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/student/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { StatusBadge } from "@/components/student/ui/status-badge";
import { useStudentData } from "@/lib/student/store";
import type { ActivityType, Course } from "@/lib/student/types";
import { formatDate, formatNumber, formatPercent } from "@/lib/student/format";
import { cn } from "@/lib/utils";

const ACTIVITY_ICONS: Record<ActivityType, LucideIcon> = {
  learning: BookOpenIcon,
  result: TrophyIcon,
  saved: BookmarkIcon,
  exam: CalendarCheckIcon,
  profile: SettingsIcon,
  material: LibraryBigIcon,
};

function courseProgress(course: Course) {
  if (course.lessons.length === 0) {
    return 0;
  }
  return (course.completedLessonIds.length / course.lessons.length) * 100;
}

export default function DashboardOverviewPage() {
  const { data } = useStudentData();
  const locale = useLocale();
  const t = useTranslations("Student.overview");
  const tNav = useTranslations("Student.nav");
  const tActivity = useTranslations(
    "Student.overview.activity",
  ) as (key: string) => string;
  const tLevels = useTranslations("Student.profile.levels") as (
    key: string,
  ) => string;
  const tActions = useTranslations("Student.actions");

  const levelLabel = tLevels(data.profile.academicLevel);
  const completedLessons = data.courses.reduce(
    (total, course) => total + course.completedLessonIds.length,
    0,
  );
  const totalLessons = data.courses.reduce(
    (total, course) => total + course.lessons.length,
    0,
  );
  const averageCourseProgress =
    data.courses.length === 0
      ? 0
      : data.courses.reduce(
          (total, course) => total + courseProgress(course),
          0,
        ) / data.courses.length;
  const questionsPracticed = data.attempts.reduce(
    (total, attempt) => total + attempt.total,
    0,
  );
  const averageAccuracy =
    data.attempts.length === 0
      ? 0
      : Math.round(
          data.attempts.reduce((total, attempt) => total + attempt.percent, 0) /
            data.attempts.length,
        );
  const savedCount =
    data.bookmarkedQuestionIds.length + data.bookmarkedMaterialIds.length;

  const continueCourses = [...data.courses]
    .sort((a, b) => {
      const aMatch = data.profile.interests.some((interest) =>
        a.subject.toLowerCase().includes(interest.toLowerCase()),
      );
      const bMatch = data.profile.interests.some((interest) =>
        b.subject.toLowerCase().includes(interest.toLowerCase()),
      );
      if (aMatch !== bMatch) {
        return aMatch ? -1 : 1;
      }
      return courseProgress(a) - courseProgress(b);
    })
    .slice(0, 3);

  const upcomingExam = data.exams
    .filter((exam) => exam.status === "upcoming")
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0];

  const quickActions = [
    {
      href: "/dashboard/student/learning",
      label: tNav("learning"),
      icon: BookOpenIcon,
    },
    {
      href: "/dashboard/student/questions",
      label: tNav("questions"),
      icon: HelpCircleIcon,
    },
    {
      href: "/dashboard/student/practice",
      label: tNav("practice"),
      icon: PenLineIcon,
    },
    {
      href: "/dashboard/student/exams",
      label: tNav("exams"),
      icon: CalendarCheckIcon,
    },
    {
      href: "/dashboard/student/results",
      label: tNav("results"),
      icon: TrophyIcon,
    },
    {
      href: "/dashboard/student/materials",
      label: tNav("materials"),
      icon: LibraryBigIcon,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tNav("overview")}
        title={t("welcome", { name: data.profile.name })}
        description={t("subtitle", { level: levelLabel })}
      />

      <Card className="overflow-hidden border-primary/15 bg-gradient-to-br from-primary/15 via-violet-500/10 to-sky-500/10">
        <CardContent className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="primary">{levelLabel}</StatusBadge>
              <StatusBadge tone="success">
                {tActions("bookmarked")} · {savedCount}
              </StatusBadge>
            </div>
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {t("continueLearning")}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {data.courses[0]?.description ??
                t("recentActivityEmpty")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard/student/learning"
                className={buttonVariants({ className: "rounded-xl" })}
              >
                {tActions("continue")}
              </Link>
              <Link
                href="/dashboard/student/practice"
                className={buttonVariants({
                  variant: "outline",
                  className: "rounded-xl",
                })}
              >
                {tActions("startPractice")}
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:w-[26rem]">
            {quickActions.slice(0, 3).map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="rounded-xl border border-border/70 bg-background/60 p-3 transition-colors hover:border-primary/25 hover:bg-background/80"
                >
                  <Icon aria-hidden="true" className="size-4 text-primary" />
                  <p className="mt-2 text-[11px] font-medium">{action.label}</p>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("stats.courses")}
          value={String(data.courses.length)}
          hint={`${completedLessons}/${totalLessons} ${t("stats.lessons")}`}
          icon={BookOpenIcon}
          accent="primary"
        />
        <StatCard
          label={t("stats.questions")}
          value={formatNumber(questionsPracticed, locale)}
          hint={`${data.attempts.length} ${t("stats.attempts")}`}
          icon={HelpCircleIcon}
          accent="sky"
        />
        <StatCard
          label={t("stats.accuracy")}
          value={formatPercent(averageAccuracy)}
          hint={`${averageCourseProgress.toFixed(0)}% ${t("stats.courses")}`}
          icon={TrendingUpIcon}
          accent="emerald"
        />
        <StatCard
          label={t("stats.saved")}
          value={String(savedCount)}
          hint={t("viewAll")}
          icon={BookmarkIcon}
          accent="violet"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-x-0 pb-4">
            <div>
              <CardTitle className="text-base">
                {t("continueLearning")}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {t("personalizedFor", {
                  interests: data.profile.interests.join(", "),
                })}
              </p>
            </div>
            <Link
              href="/dashboard/student/learning"
              className="text-xs font-medium text-primary hover:underline"
            >
              {t("viewAll")}
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {continueCourses.map((course) => {
              const progress = courseProgress(course);
              return (
                <div
                  key={course.id}
                  className="flex flex-col gap-3 rounded-xl border border-border/70 p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium">{course.title}</p>
                      <StatusBadge tone="neutral">{course.subject}</StatusBadge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {course.completedLessonIds.length}/
                      {course.lessons.length} {t("stats.lessons")}
                    </p>
                    <Progress value={progress} className="mt-2" />
                  </div>
                  <Link
                    href="/dashboard/student/learning"
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className:
                        "shrink-0 rounded-lg",
                    })}
                  >
                    {tActions("continue")}
                  </Link>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">{t("upcomingExam")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingExam ? (
              <>
                <div className="space-y-1">
                  <p className="text-sm font-medium">{upcomingExam.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(upcomingExam.startsAt, locale)} ·{" "}
                    {upcomingExam.durationMin} min
                  </p>
                </div>
                <StatusBadge tone="warning">
                  {upcomingExam.questionCount} {t("stats.examQuestions")}
                </StatusBadge>
                <Link
                  href="/dashboard/student/exams"
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "w-full rounded-lg",
                  })}
                >
                  {t("viewAll")}
                </Link>
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium">{t("noUpcoming")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("noUpcomingDescription")}
                </p>
                <Link
                  href="/dashboard/student/exams"
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "w-full rounded-lg",
                  })}
                >
                  {t("viewAll")}
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-x-0 pb-4">
          <div>
            <CardTitle className="text-base">{t("recentActivity")}</CardTitle>
            <p className="text-xs text-muted-foreground">
              {t("viewAll")}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {data.activities.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t("recentActivityEmpty")}
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {data.activities.slice(0, 6).map((activity) => {
                const Icon = ACTIVITY_ICONS[activity.type];
                return (
                  <li
                    key={activity.id}
                    className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <span className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">
                          {activity.title}
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          {tActivity(activity.type)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {activity.description}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatDate(activity.date, locale)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className={cn(
                buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "rounded-lg",
                }),
                "gap-2",
              )}
            >
              <Icon aria-hidden="true" className="size-3.5" />
              {action.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}