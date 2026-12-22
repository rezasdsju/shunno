"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ClipboardCheckIcon,
  FlaskConicalIcon,
  HistoryIcon,
  PenLineIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { StatCard } from "@/components/admin/ui/stat-card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/student/ui/page-header";
import { EmptyState } from "@/components/student/ui/empty-state";
import { StatusBadge } from "@/components/student/ui/status-badge";
import { PracticeRunnerDialog } from "@/components/student/dialogs/practice-runner-dialog";
import { useStudentData } from "@/lib/student/store";
import type { PracticeTest } from "@/lib/student/types";
import { formatDate, formatPercent } from "@/lib/student/format";

type Filter = "all" | "topic" | "mock";

export default function PracticePage() {
  const { data, actions } = useStudentData();
  const locale = useLocale();
  const t = useTranslations("Student.practice");
  const tQuestions = useTranslations("Student.questions");
  const tTypes = useTranslations("Student.practice.types");
  const [filter, setFilter] = useState<Filter>("all");
  const [activeTest, setActiveTest] = useState<PracticeTest | null>(null);

  const attempts = useMemo(
    () =>
      [...data.attempts].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      ),
    [data.attempts],
  );
  const averageScore =
    attempts.length === 0
      ? 0
      : Math.round(
          attempts.reduce((total, attempt) => total + attempt.percent, 0) /
            attempts.length,
        );
  const questionsPracticed = attempts.reduce(
    (total, attempt) => total + attempt.total,
    0,
  );

  const visibleTests = data.tests.filter(
    (test) => filter === "all" || test.kind === filter,
  );

  const activeQuestions = activeTest
    ? data.questions.filter((question) =>
        activeTest.questionIds.includes(question.id),
      )
    : [];

  const tabs: Array<{ value: Filter; label: string }> = [
    { value: "all", label: t("all") },
    { value: "topic", label: t("topicPractice") },
    { value: "mock", label: t("mockTests") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("tests")}
        title={t("title")}
        description={t("description")}
        actions={
          <Link
            href="/dashboard/student/results"
            className={buttonVariants({
              variant: "outline",
              className: "rounded-xl",
            })}
          >
            {t("viewResults")}
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={t("attempts")}
          value={String(attempts.length)}
          icon={HistoryIcon}
          accent="primary"
        />
        <StatCard
          label={t("averageScore")}
          value={formatPercent(averageScore)}
          icon={ClipboardCheckIcon}
          accent="emerald"
        />
        <StatCard
          label={t("questionsPracticed")}
          value={String(questionsPracticed)}
          icon={PenLineIcon}
          accent="sky"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Button
            key={tab.value}
            type="button"
            size="sm"
            variant={filter === tab.value ? "default" : "outline"}
            onClick={() => setFilter(tab.value)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-sm font-semibold">{t("tests")}</h2>
          {visibleTests.length === 0 ? (
            <Card>
              <EmptyState
                icon={FlaskConicalIcon}
                title={t("noTests")}
                description={t("noTestsDescription")}
              />
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {visibleTests.map((test) => (
                <Card
                  key={test.id}
                  className="flex flex-col justify-between py-4"
                >
                  <CardContent className="space-y-3 py-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary">
                        {tTypes(test.kind)}
                      </Badge>
                      <Badge variant="outline">{test.subject}</Badge>
                      <StatusBadge tone="neutral">
                        {tQuestions(test.difficulty)}
                      </StatusBadge>
                    </div>
                    <h3 className="text-sm font-semibold">{test.title}</h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {test.description}
                    </p>
                    <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                      <span>
                        {t("duration", { minutes: test.durationMin })}
                      </span>
                      <span>
                        {t("questions", {
                          count: test.questionIds.length,
                        })}
                      </span>
                    </div>
                  </CardContent>
                  <CardFooter className="py-0">
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() => setActiveTest(test)}
                    >
                      <PenLineIcon aria-hidden="true" className="size-4" />
                      {t("startTest")}
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <HistoryIcon
                aria-hidden="true"
                className="size-4 text-primary"
              />
              <CardTitle className="text-base">{t("history")}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {attempts.length === 0 ? (
              <EmptyState
                icon={HistoryIcon}
                title={t("noAttempts")}
                description={t("noAttemptsDescription")}
              />
            ) : (
              <ul className="space-y-3">
                {attempts.slice(0, 5).map((attempt) => (
                  <li
                    key={attempt.id}
                    className="space-y-1 rounded-xl border border-border/70 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">
                        {attempt.testTitle}
                      </p>
                      <StatusBadge
                        tone={
                          attempt.percent >= 70 ? "success" : "warning"
                        }
                      >
                        {formatPercent(attempt.percent)}
                      </StatusBadge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {attempt.correct}/{attempt.total} ·{" "}
                      {formatDate(attempt.date, locale)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {activeTest ? (
        <PracticeRunnerDialog
          key={activeTest.id}
          test={activeTest}
          questions={activeQuestions}
          open={Boolean(activeTest)}
          onOpenChange={(open) => {
            if (!open) {
              setActiveTest(null);
            }
          }}
          onComplete={(attempt) => actions.submitAttempt(attempt)}
        />
      ) : null}
    </div>
  );
}