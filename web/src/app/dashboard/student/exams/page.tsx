"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CalendarCheckIcon,
  CalendarIcon,
  CheckCircleIcon,
  InfoIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { StatCard } from "@/components/admin/ui/stat-card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/student/ui/page-header";
import { EmptyState } from "@/components/student/ui/empty-state";
import { StatusBadge } from "@/components/student/ui/status-badge";
import { ExamInstructionsDialog } from "@/components/student/dialogs/exam-instructions-dialog";
import { useStudentData } from "@/lib/student/store";
import type { Exam } from "@/lib/student/types";
import { formatDate } from "@/lib/student/format";

type Filter = "all" | Exam["status"];

export default function ExamsPage() {
  const { data, actions } = useStudentData();
  const locale = useLocale();
  const t = useTranslations("Student.exams");
  const tActions = useTranslations("Student.actions");
  const tLevels = useTranslations("Student.profile.levels") as (
    key: string,
  ) => string;
  const [filter, setFilter] = useState<Filter>("all");
  const [activeExam, setActiveExam] = useState<Exam | null>(null);

  const visibleExams = data.exams.filter(
    (exam) => filter === "all" || exam.status === filter,
  );

  const availableCount = data.exams.filter(
    (exam) => exam.status === "available",
  ).length;
  const upcomingCount = data.exams.filter(
    (exam) => exam.status === "upcoming",
  ).length;
  const registeredCount = data.registeredExamIds.length;

  const toggleRegistration = (exam: Exam) => {
    const registered = data.registeredExamIds.includes(exam.id);
    actions.toggleExamRegistration(exam.id, exam.title);
    toast.success(
      registered ? t("registrationRemoved") : t("registerSuccess"),
    );
  };

  const tabs: Array<{ value: Filter; label: string }> = [
    { value: "all", label: t("all") },
    { value: "available", label: t("available") },
    { value: "upcoming", label: t("upcoming") },
    { value: "closed", label: t("closed") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("title")}
        title={t("title")}
        description={t("description")}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={t("available")}
          value={String(availableCount)}
          icon={CalendarCheckIcon}
          accent="emerald"
        />
        <StatCard
          label={t("upcoming")}
          value={String(upcomingCount)}
          icon={CalendarIcon}
          accent="amber"
        />
        <StatCard
          label={t("registered")}
          value={String(registeredCount)}
          icon={CheckCircleIcon}
          accent="primary"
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

      {visibleExams.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarIcon}
            title={t("noExams")}
            description={t("noExamsDescription")}
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visibleExams.map((exam) => {
            const registered =
              data.registeredExamIds.includes(exam.id);
            const statusTone =
              exam.status === "available"
                ? "success"
                : exam.status === "upcoming"
                  ? "warning"
                  : "neutral";
            return (
              <Card
                key={exam.id}
                className="flex flex-col justify-between py-4"
              >
                <CardHeader className="flex-row items-start justify-between space-x-0 pb-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary">{exam.category}</Badge>
                      <StatusBadge tone={statusTone}>
                        {t(exam.status)}
                      </StatusBadge>
                    </div>
                    <CardTitle className="text-base">
                      {exam.title}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {tLevels(exam.level)} · {exam.durationMin} min ·{" "}
                      {exam.totalMarks} marks
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground sm:grid-cols-3">
                    <span>
                      {t("startsAt")}:{" "}
                      {formatDate(exam.startsAt, locale)}
                    </span>
                    <span>
                      {t("questions")}: {exam.questionCount}
                    </span>
                    <span>
                      {t("totalMarks")}: {exam.totalMarks}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveExam(exam)}
                    >
                      <InfoIcon aria-hidden="true" className="size-4" />
                      {t("instructions")}
                    </Button>
                    {exam.status === "closed" ? (
                      <Link
                        href="/dashboard/student/results"
                        className={buttonVariants({ size: "sm" })}
                      >
                        {t("viewResults")}
                      </Link>
                    ) : registered ? (
                      <Button type="button" size="sm" variant="secondary" disabled>
                        {tActions("registered")}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => toggleRegistration(exam)}
                      >
                        {tActions("register")}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {activeExam ? (
        <ExamInstructionsDialog
          exam={activeExam}
          open={Boolean(activeExam)}
          registered={data.registeredExamIds.includes(activeExam.id)}
          onOpenChange={(open) => {
            if (!open) {
              setActiveExam(null);
            }
          }}
          onToggleRegistration={() => toggleRegistration(activeExam)}
        />
      ) : null}
    </div>
  );
}