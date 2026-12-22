"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRightIcon,
  BookOpenIcon,
  ClipboardCheckIcon,
  DownloadIcon,
  FileTextIcon,
  LightbulbIcon,
  LibraryBigIcon,
  TrendingUpIcon,
  TrophyIcon,
  UsersIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  AreaChart,
  DonutChart,
  HorizontalBars,
} from "@/components/admin/ui/charts";
import { SegmentedControl } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { EmptyState, PageSkeleton } from "@/components/admin/ui/states";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  downloadCsv,
  formatMonth,
  formatNumber,
  formatPercent,
  localized,
} from "@/lib/admin/format";
import { REFERENCE_NOW } from "@/lib/admin/seed";
import { useAdminStore } from "@/lib/admin/store";
import type { TrendPoint } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

type RangeKey = "30d" | "6m" | "12m";

const RANGE_MONTHS: Record<RangeKey, number> = {
  "30d": 2,
  "6m": 6,
  "12m": 12,
};

const RANGE_DAYS: Record<RangeKey, number> = {
  "30d": 30,
  "6m": 182,
  "12m": 365,
};

function sumBy(points: TrendPoint[], pick: (point: TrendPoint) => number) {
  return points.reduce((sum, point) => sum + pick(point), 0);
}

export default function AnalyticsPage() {
  const t = useTranslations("Admin.analytics");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const {
    hydrated,
    registrations,
    participation,
    engagement,
    questions,
    exams,
    materials,
    submissions,
  } = useAdminStore();

  const [range, setRange] = useState<RangeKey>("6m");

  const view = useMemo(() => {
    const months = RANGE_MONTHS[range];
    const registrationSlice = registrations.slice(-months);
    const participationSlice = participation.slice(-months);
    const previousRegistrations = registrations.slice(-months * 2, -months);
    const previousParticipation = participation.slice(-months * 2, -months);

    const currentActive = sumBy(
      registrationSlice,
      (point) => point.secondary ?? 0,
    );
    const previousActive = sumBy(
      previousRegistrations,
      (point) => point.secondary ?? 0,
    );
    const currentParticipation = sumBy(participationSlice, (point) => point.value);
    const previousParticipationTotal = sumBy(
      previousParticipation,
      (point) => point.value,
    );

    const cutoff = new Date(REFERENCE_NOW).getTime() - RANGE_DAYS[range] * 86_400_000;
    const periodSubmissions = submissions.filter(
      (submission) => new Date(submission.submittedAt).getTime() >= cutoff,
    );
    const avgScore =
      periodSubmissions.length > 0
        ? periodSubmissions.reduce(
            (sum, submission) => sum + submission.percentage,
            0,
          ) / periodSubmissions.length
        : 0;

    const contentEngagement = materials.reduce(
      (sum, material) => sum + material.views + material.downloads,
      0,
    );

    const totalAttempts = sumBy(participationSlice, (point) => point.value);
    const totalPassed = sumBy(
      participationSlice,
      (point) => point.secondary ?? 0,
    );
    const passRate = totalAttempts > 0 ? (totalPassed / totalAttempts) * 100 : 0;

    const totalRegistered = sumBy(registrationSlice, (point) => point.value);
    const totalActive = sumBy(registrationSlice, (point) => point.secondary ?? 0);

    return {
      registrationSlice,
      participationSlice,
      currentActive,
      currentParticipation,
      activeDelta:
        previousActive > 0
          ? Math.round(((currentActive - previousActive) / previousActive) * 100)
          : undefined,
      participationDelta:
        previousParticipationTotal > 0
          ? Math.round(
              ((currentParticipation - previousParticipationTotal) /
                previousParticipationTotal) *
                100,
            )
          : undefined,
      avgScore,
      contentEngagement,
      totalAttempts,
      totalPassed,
      passRate,
      totalRegistered,
      totalActive,
    };
  }, [materials, participation, range, registrations, submissions]);

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const registrationLabels = view.registrationSlice.map((point) =>
    formatMonth(point.date, locale),
  );
  const participationLabels = view.participationSlice.map((point) =>
    formatMonth(point.date, locale),
  );

  const subjectEngagement = [...engagement].sort((a, b) => b.value - a.value);
  const topSubjects = subjectEngagement.slice(0, 6);
  const maxSubjectActivity = Math.max(
    ...subjectEngagement.map((item) => item.value + (item.secondary ?? 0)),
    1,
  );

  const difficultyCounts = {
    easy: questions.filter((question) => question.difficulty === "easy").length,
    medium: questions.filter((question) => question.difficulty === "medium")
      .length,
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

  const topExams = [...exams]
    .sort((a, b) => b.participants - a.participants || b.passRate - a.passRate)
    .slice(0, 5);

  const topMaterials = [...materials]
    .sort((a, b) => b.views - a.views || b.downloads - a.downloads)
    .slice(0, 5);

  const hasSeriesData =
    view.registrationSlice.length > 0 || view.participationSlice.length > 0;

  const handleExport = () => {
    downloadCsv(
      "shunno-analytics.csv",
      view.registrationSlice.map((point, index) => {
        const attemptPoint = view.participationSlice[index];
        const attempts = attemptPoint?.value ?? 0;
        const passed = attemptPoint?.secondary ?? 0;
        return {
          month: point.date.slice(0, 7),
          new_students: point.value,
          active_students: point.secondary ?? 0,
          exam_attempts: attempts,
          passed_attempts: passed,
          pass_rate_percent: attempts > 0 ? Math.round((passed / attempts) * 100) : 0,
        };
      }),
    );
    toast.success(t("exportSuccess"), { description: t("reportNote") });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <SegmentedControl
              value={range}
              onChange={setRange}
              ariaLabel={t("rangeLabel")}
              options={[
                { value: "30d", label: t("range30d") },
                { value: "6m", label: t("range6m") },
                { value: "12m", label: t("range12m") },
              ]}
            />
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={handleExport}
            >
              <DownloadIcon aria-hidden="true" />
              {t("export")}
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("activeStudents")}
          value={formatNumber(view.currentActive, locale)}
          hint={t("activeStudentsHint")}
          delta={view.activeDelta}
          icon={UsersIcon}
          accent="primary"
          trend={view.registrationSlice.map((point) => point.secondary ?? 0)}
        />
        <StatCard
          label={t("examParticipation")}
          value={formatNumber(view.currentParticipation, locale)}
          hint={t("examParticipationHint")}
          delta={view.participationDelta}
          icon={ClipboardCheckIcon}
          accent="sky"
          trend={view.participationSlice.map((point) => point.value)}
        />
        <StatCard
          label={t("avgScore")}
          value={formatPercent(view.avgScore, locale)}
          hint={t("avgScoreHint")}
          icon={TrendingUpIcon}
          accent="emerald"
        />
        <StatCard
          label={t("contentEngagement")}
          value={formatNumber(view.contentEngagement, locale)}
          hint={t("contentEngagementHint")}
          icon={BookOpenIcon}
          accent="amber"
        />
      </div>

      {!hasSeriesData ? (
        <Panel>
          <EmptyState
            icon={TrendingUpIcon}
            title={t("noData")}
            description={t("noDataHint")}
          />
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-3">
            <Panel
              className="xl:col-span-2"
              title={t("growthTitle")}
              description={t("growthDesc")}
            >
              <AreaChart
                ariaLabel={t("growthTitle")}
                labels={registrationLabels}
                series={[
                  {
                    name: t("growthRegistered"),
                    values: view.registrationSlice.map((point) => point.value),
                    color: "primary",
                  },
                  {
                    name: t("growthActive"),
                    values: view.registrationSlice.map(
                      (point) => point.secondary ?? 0,
                    ),
                    color: "emerald",
                  },
                ]}
              />
              <dl className="mt-4 grid gap-3 border-t border-border/60 pt-3 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <dt className="text-muted-foreground">
                    {t("growthRegistered")}
                  </dt>
                  <dd className="font-semibold tabular-nums">
                    {formatNumber(view.totalRegistered, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <dt className="text-muted-foreground">{t("growthActive")}</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatNumber(view.totalActive, locale)}
                  </dd>
                </div>
              </dl>
            </Panel>

            <Panel
              title={t("difficultyTitle")}
              description={t("difficultyDesc")}
            >
              <DonutChart
                ariaLabel={t("difficultyTitle")}
                centerValue={formatNumber(questions.length, locale)}
                centerLabel={t("questionMix")}
                segments={difficultySegments}
                className="pt-2"
              />
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Panel
              className="xl:col-span-2"
              title={t("successTitle")}
              description={t("successDesc")}
            >
              <AreaChart
                ariaLabel={t("successTitle")}
                labels={participationLabels}
                series={[
                  {
                    name: t("attempts"),
                    values: view.participationSlice.map((point) => point.value),
                    color: "sky",
                  },
                  {
                    name: t("totalPassed"),
                    values: view.participationSlice.map(
                      (point) => point.secondary ?? 0,
                    ),
                    color: "emerald",
                  },
                ]}
              />
              <dl className="mt-4 grid gap-3 border-t border-border/60 pt-3 sm:grid-cols-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <dt className="text-muted-foreground">{t("totalAttempts")}</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatNumber(view.totalAttempts, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <dt className="text-muted-foreground">{t("totalPassed")}</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatNumber(view.totalPassed, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <dt className="text-muted-foreground">{t("passRate")}</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPercent(view.passRate, locale)}
                  </dd>
                </div>
              </dl>
            </Panel>

            <Panel
              title={t("insightTitle")}
              description={t("insightDesc")}
              className="bg-gradient-to-br from-primary/[0.06] via-card to-card"
            >
              <div className="flex h-full flex-col gap-4">
                <div className="space-y-2">
                  <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <LightbulbIcon aria-hidden="true" className="size-4" />
                  </span>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("insightBody")}
                  </p>
                </div>
                <Link
                  href="/admin/questions"
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "mt-auto h-9 w-fit gap-1.5",
                  })}
                >
                  {t("insightCta")}
                  <ArrowRightIcon aria-hidden="true" />
                </Link>
              </div>
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Panel
              className="xl:col-span-2"
              title={t("engagementTitle")}
              description={t("engagementDesc")}
            >
              <HorizontalBars
                items={subjectEngagement.map((item) => ({
                  id: item.id,
                  label: localized(item.label, locale),
                  value: item.value,
                  secondary: item.secondary,
                }))}
                primaryLabel={t("engagementViews")}
                secondaryLabel={t("engagementAttempts")}
                valueFormatter={(value) => formatNumber(value, locale)}
              />
            </Panel>

            <Panel
              title={t("topExamsTitle")}
              description={t("topExamsDesc")}
              action={<Badge variant="muted">{t("topPerforming")}</Badge>}
            >
              <ol className="space-y-3">
                {topExams.map((exam, index) => (
                  <li
                    key={exam.id}
                    className="flex items-start gap-3 rounded-xl border border-border/70 bg-background/60 p-3"
                  >
                    <span
                      className={cn(
                        "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
                        index === 0
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {formatNumber(index + 1, locale)}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <Link
                        href={`/admin/exams/${exam.id}`}
                        className="line-clamp-2 text-xs leading-snug font-medium outline-none hover:text-primary focus-visible:underline"
                      >
                        {localized(exam.title, locale)}
                      </Link>
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <TrophyIcon aria-hidden="true" className="size-3" />
                          {t("participants")}:{" "}
                          {formatNumber(exam.participants, locale)}
                        </span>
                        <span>
                          {t("passRate")}: {formatPercent(exam.passRate, locale)}
                        </span>
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Panel
              title={t("topSubjectsTitle")}
              description={t("topSubjectsDesc")}
            >
              <ul className="space-y-3">
                {topSubjects.map((item, index) => {
                  const activity = item.value + (item.secondary ?? 0);
                  return (
                    <li key={item.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground tabular-nums">
                            {formatNumber(index + 1, locale)}
                          </span>
                          <span className="truncate font-medium">
                            {localized(item.label, locale)}
                          </span>
                        </span>
                        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                          {t("engagementViews")}:{" "}
                          {formatNumber(item.value, locale)} ·{" "}
                          {t("engagementAttempts")}:{" "}
                          {formatNumber(item.secondary ?? 0, locale)}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{
                            width: `${Math.max(
                              (activity / maxSubjectActivity) * 100,
                              4,
                            )}%`,
                          }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Panel>

            <Panel
              title={t("topMaterialsTitle")}
              description={t("topMaterialsDesc")}
              action={
                <LibraryBigIcon
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
              }
            >
              <ul className="divide-y divide-border/60">
                {topMaterials.map((material, index) => (
                  <li
                    key={material.id}
                    className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground tabular-nums">
                      {formatNumber(index + 1, locale)}
                    </span>
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileTextIcon aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/materials?preview=${material.id}`}
                        className="line-clamp-1 text-xs font-medium outline-none hover:text-primary focus-visible:underline"
                      >
                        {localized(material.title, locale)}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">
                        {tEnums(`materialType.${material.type}`)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right text-[11px] tabular-nums">
                      <p className="font-medium">
                        {formatNumber(material.views, locale)}{" "}
                        <span className="font-normal text-muted-foreground">
                          {t("views")}
                        </span>
                      </p>
                      <p className="text-muted-foreground">
                        {formatNumber(material.downloads, locale)}{" "}
                        {t("downloadsLabel")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </>
      )}

      <p className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
        {t("reportNote")}
      </p>
    </div>
  );
}
