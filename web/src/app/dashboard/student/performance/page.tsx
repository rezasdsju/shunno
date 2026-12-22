"use client";

import Link from "next/link";
import {
  AwardIcon,
  BookOpenIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { StatCard } from "@/components/admin/ui/stat-card";
import {
  AreaChart,
  BarChart,
  HorizontalBars,
} from "@/components/admin/ui/charts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/student/ui/page-header";
import { EmptyState } from "@/components/student/ui/empty-state";
import { StatusBadge } from "@/components/student/ui/status-badge";
import { Progress } from "@/components/ui/progress";
import { useStudentData } from "@/lib/student/store";
import { formatPercent } from "@/lib/student/format";

export default function PerformancePage() {
  const { data } = useStudentData();
  const t = useTranslations("Student.performance");

  const averageAccuracy =
    data.performance.length === 0
      ? 0
      : Math.round(
          data.performance.reduce(
            (total, subject) => total + subject.accuracy,
            0,
          ) / data.performance.length,
        );
  const totalAttempts = data.performance.reduce(
    (total, subject) => total + subject.attempts,
    0,
  );
  const weakTopics = data.performance.flatMap((subject) =>
    subject.weakTopics.map((topic) => ({
      ...topic,
      subject: subject.subject,
    })),
  );
  const sortedWeakTopics = [...weakTopics].sort(
    (a, b) => a.accuracy - b.accuracy,
  );
  const strongSubjects = data.performance.filter(
    (subject) => subject.accuracy >= 80,
  ).length;

  const averageTrend = data.performance[0]?.trend.map((_, index) => {
    const values = data.performance
      .map((subject) => subject.trend[index])
      .filter((value): value is number => typeof value === "number");
    return values.length === 0
      ? 0
      : Math.round(
          values.reduce((total, value) => total + value, 0) / values.length,
        );
  }) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("subjectPerformance")}
        title={t("title")}
        description={t("description")}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("averageAccuracy")}
          value={formatPercent(averageAccuracy)}
          icon={TrendingUpIcon}
          accent="emerald"
        />
        <StatCard
          label={t("totalAttempts")}
          value={String(totalAttempts)}
          icon={BookOpenIcon}
          accent="primary"
        />
        <StatCard
          label={t("weakTopics")}
          value={String(sortedWeakTopics.length)}
          icon={TrendingDownIcon}
          accent="amber"
        />
        <StatCard
          label={t("strongSubjects") ?? t("averageAccuracy")}
          value={String(strongSubjects)}
          icon={AwardIcon}
          accent="sky"
        />
      </div>

      {data.performance.length === 0 ? (
        <Card>
          <EmptyState
            icon={TrendingUpIcon}
            title={t("noData")}
            description={t("noDataDescription")}
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">
                  {t("subjectPerformance")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <BarChart
                  labels={data.performance.map((subject) => subject.subject)}
                  values={data.performance.map((subject) => subject.accuracy)}
                  ariaLabel={t("subjectPerformance")}
                  valueSuffix="%"
                />
                <ul className="divide-y divide-border/70">
                  {data.performance.map((subject) => (
                    <li
                      key={subject.subject}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {subject.subject}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {t("attempts")}: {subject.attempts} ·{" "}
                          {t("averageScore")}: {subject.averageScore}
                        </p>
                      </div>
                      <StatusBadge
                        tone={
                          subject.accuracy >= 80
                            ? "success"
                            : subject.accuracy >= 70
                              ? "warning"
                              : "danger"
                        }
                      >
                        {formatPercent(subject.accuracy)}
                      </StatusBadge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">
                  {t("recentTrend")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <AreaChart
                  labels={["W1", "W2", "W3", "W4", "W5", "W6", "W7"]}
                  series={[
                    {
                      name: t("recentTrend"),
                      values: averageTrend,
                      color: "primary",
                    },
                  ]}
                  ariaLabel={t("recentTrend")}
                />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-center justify-between space-x-0 pb-4">
                <div>
                  <CardTitle className="text-base">
                    {t("weakTopicsTitle")}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {t("recommendation")}
                  </p>
                </div>
                <Link
                  href="/dashboard/student/practice"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {t("practiceLink")}
                </Link>
              </CardHeader>
              <CardContent>
                {sortedWeakTopics.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    {t("noData")}
                  </p>
                ) : (
                  <HorizontalBars
                    items={sortedWeakTopics.slice(0, 8).map((topic) => ({
                      id: `${topic.subject}-${topic.topic}`,
                      label: `${topic.topic} · ${topic.subject}`,
                      value: topic.accuracy,
                    }))}
                    valueFormatter={(value) => formatPercent(value)}
                    primaryLabel={t("accuracy")}
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">
                  {t("subjectPerformance")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.performance.map((subject) => (
                  <div
                    key={subject.subject}
                    className="space-y-1.5 rounded-xl border border-border/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">
                        {subject.subject}
                      </p>
                      <StatusBadge tone="neutral">
                        {formatPercent(subject.accuracy)}
                      </StatusBadge>
                    </div>
                    <Progress value={subject.accuracy} />
                    <p className="text-[11px] text-muted-foreground">
                      {t("attempts")}: {subject.attempts} ·{" "}
                      {t("averageScore")}: {subject.averageScore}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}