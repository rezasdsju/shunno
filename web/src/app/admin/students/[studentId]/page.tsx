"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeftIcon,
  BanIcon,
  ClipboardListIcon,
  EyeIcon,
  FlameIcon,
  MailIcon,
  SendIcon,
  ShieldAlertIcon,
  TrendingUpIcon,
  TrophyIcon,
  UserCheckIcon,
} from "lucide-react";
import { toast } from "sonner";
import { HorizontalBars } from "@/components/admin/ui/charts";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { InfoRow } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { EmptyState, PageSkeleton } from "@/components/admin/ui/states";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { StudentMessageDialog } from "@/components/admin/students/message-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  getInitials,
  localized,
} from "@/lib/admin/format";
import { nodeName } from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import type { Exam, Student, Submission } from "@/lib/admin/types";

export default function StudentDetailPage() {
  const params = useParams<{ studentId: string }>();
  return <StudentDetail studentId={params.studentId} />;
}

function StudentDetail({ studentId }: { studentId: string }) {
  const t = useTranslations("Admin.students");
  const { hydrated, students } = useAdminStore();
  const student = students.find((item) => item.id === studentId);

  if (!hydrated) {
    return <PageSkeleton />;
  }

  if (!student) {
    return (
      <Panel title={t("notFoundTitle")}>
        <EmptyState
          icon={EyeIcon}
          title={t("notFoundTitle")}
          description={t("notFoundDesc")}
          action={
            <Link
              href="/admin/students"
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

  return <StudentDetailContent key={student.id} student={student} />;
}

function StudentDetailContent({ student }: { student: Student }) {
  const t = useTranslations("Admin.students");
  const tCommon = useTranslations("Admin.common");
  const locale = useLocale();
  const {
    academicNodes,
    submissions,
    exams,
    setStudentStatus,
  } = useAdminStore();

  const [messageOpen, setMessageOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const studentSubmissions = useMemo(
    () =>
      submissions
        .filter((submission) => submission.studentId === student.id)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [student.id, submissions],
  );

  const examById = useMemo(() => {
    const map = new Map<string, Exam>();
    for (const exam of exams) {
      map.set(exam.id, exam);
    }
    return map;
  }, [exams]);

  const historyRows = useMemo(
    () =>
      studentSubmissions.map((submission) => ({
        submission,
        exam: examById.get(submission.examId),
      })),
    [examById, studentSubmissions],
  );

  const performanceItems = useMemo(
    () =>
      [...studentSubmissions]
        .sort((a, b) => b.percentage - a.percentage)
        .map((submission) => ({
          id: submission.id,
          label: (() => {
            const exam = examById.get(submission.examId);
            return exam ? localized(exam.title, locale) : submission.examId;
          })(),
          value: submission.percentage,
        })),
    [examById, locale, studentSubmissions],
  );

  const bestRank =
    studentSubmissions.length > 0
      ? Math.min(...studentSubmissions.map((item) => item.rank))
      : null;
  const totalTime = studentSubmissions.reduce(
    (sum, submission) => sum + submission.timeSpentMinutes,
    0,
  );
  const flaggedCount = studentSubmissions.filter(
    (submission) => submission.flags.length > 0 || submission.status === "flagged",
  ).length;

  const isSuspended = student.status === "suspended";
  const isInvited = student.status === "invited";

  const handleToggleStatus = () => {
    const next = isSuspended ? "active" : "suspended";
    setStudentStatus(student.id, next);
    toast.success(
      next === "suspended" ? t("suspendSuccess") : t("reactivateSuccess"),
    );
    setConfirmOpen(false);
  };

  const columns: DataTableColumn<{ submission: Submission; exam?: Exam }>[] = [
    {
      id: "exam",
      header: t("examHistory"),
      sortable: true,
      sortValue: (row) => row.exam?.title.en ?? row.submission.examId,
      className: "min-w-[200px] max-w-[300px]",
      cell: (row) =>
        row.exam ? (
          <div className="space-y-0.5">
            <Link
              href={`/admin/exams/${row.exam.id}`}
              className="line-clamp-2 text-xs font-medium outline-none hover:text-primary focus-visible:underline"
            >
              {localized(row.exam.title, locale)}
            </Link>
            <p className="font-mono text-[10px] text-muted-foreground">
              {row.submission.id}
            </p>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            {row.submission.examId}
          </span>
        ),
    },
    {
      id: "score",
      header: tCommon("score"),
      sortable: true,
      sortValue: (row) => row.submission.score,
      align: "right",
      cell: (row) => (
        <span className="text-xs font-medium tabular-nums whitespace-nowrap">
          {formatNumber(row.submission.score, locale)} /{" "}
          {formatNumber(row.submission.totalMarks, locale)}
        </span>
      ),
    },
    {
      id: "percentage",
      header: tCommon("percentage"),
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
      id: "rank",
      header: tCommon("rank"),
      sortable: true,
      sortValue: (row) => row.submission.rank,
      align: "right",
      cell: (row) => (
        <span className="text-xs tabular-nums">
          #{formatNumber(row.submission.rank, locale)}
        </span>
      ),
    },
    {
      id: "submitted",
      header: t("examHistory"),
      sortable: true,
      sortValue: (row) => new Date(row.submission.submittedAt).getTime(),
      className: "min-w-[130px]",
      cell: (row) => (
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">
          {formatDateTime(row.submission.submittedAt, locale)}
        </span>
      ),
    },
    {
      id: "status",
      header: tCommon("status"),
      sortable: true,
      sortValue: (row) => row.submission.status,
      cell: (row) => (
        <StatusBadge status={row.submission.status} group="submissionStatus" />
      ),
    },
    {
      id: "actions",
      header: tCommon("actions"),
      align: "right",
      headerClassName: "w-24",
      cell: (row) =>
        row.exam ? (
          <Link
            href={`/admin/results?submission=${row.submission.id}`}
            className={buttonVariants({
              variant: "outline",
              size: "xs",
              className: "h-7 gap-1.5",
            })}
          >
            <EyeIcon aria-hidden="true" />
            {t("viewExam")}
          </Link>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin/students"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:underline"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
          {t("back")}
        </Link>
      </div>

      <PageHeader
        eyebrow={`${t("profile")} · ${student.id}`}
        title={student.name}
        description={student.email}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => setMessageOpen(true)}
            >
              <SendIcon aria-hidden="true" />
              {t("sendMessage")}
            </Button>
            <Button
              variant={isSuspended ? "default" : "outline"}
              size="sm"
              className={
                isSuspended
                  ? "h-9 gap-1.5"
                  : "h-9 gap-1.5 text-destructive hover:text-destructive"
              }
              onClick={() => setConfirmOpen(true)}
            >
              {isSuspended ? (
                <UserCheckIcon aria-hidden="true" />
              ) : (
                <BanIcon aria-hidden="true" />
              )}
              {isSuspended ? t("reactivate") : t("suspend")}
            </Button>
          </>
        }
      />

      {isSuspended ? (
        <div className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldAlertIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-destructive"
            />
            <div className="space-y-0.5">
              <p className="text-xs font-semibold">{t("bannerTitle")}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("suspendedBanner")}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            className="h-8 shrink-0 gap-1.5"
            onClick={() => setConfirmOpen(true)}
          >
            <UserCheckIcon aria-hidden="true" />
            {t("restoreAccess")}
          </Button>
        </div>
      ) : null}

      {isInvited ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
          <MailIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
          />
          <div className="space-y-0.5">
            <p className="text-xs font-semibold">{t("bannerTitle")}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("invitedBanner")}
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("totalExams")}
          value={formatNumber(student.examsTaken, locale)}
          hint={t("examsAttempted", {
            count: formatNumber(studentSubmissions.length, locale),
          })}
          icon={ClipboardListIcon}
          accent="primary"
        />
        <StatCard
          label={t("avgScoreLabel")}
          value={formatPercent(student.avgScore, locale)}
          hint={t("avgScoreHint")}
          icon={TrendingUpIcon}
          accent="emerald"
        />
        <StatCard
          label={t("bestRankLabel")}
          value={
            bestRank !== null ? `#${formatNumber(bestRank, locale)}` : "—"
          }
          hint={t("performance")}
          icon={TrophyIcon}
          accent="amber"
        />
        <StatCard
          label={t("streakLabel")}
          value={t("streakValue", {
            count: formatNumber(student.streak, locale),
          })}
          hint={t("engagement")}
          icon={FlameIcon}
          accent="violet"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Panel
            title={t("performanceTitle")}
            description={t("performanceDesc")}
          >
            {performanceItems.length > 0 ? (
              <HorizontalBars
                items={performanceItems}
                valueFormatter={(value) => formatPercent(value, locale)}
              />
            ) : (
              <EmptyState
                icon={TrendingUpIcon}
                title={t("noSubmissions")}
                description={t("noSubmissionsHint")}
                className="py-8"
              />
            )}
          </Panel>

          <Panel
            flush
            title={t("examHistoryTitle")}
            description={t("examHistoryDesc")}
            action={
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="muted">
                  {t("examsAttempted", {
                    count: formatNumber(studentSubmissions.length, locale),
                  })}
                </Badge>
                {flaggedCount > 0 ? (
                  <Badge variant="destructive">
                    {t("flags")}: {formatNumber(flaggedCount, locale)}
                  </Badge>
                ) : null}
                <Badge variant="outline">
                  {tCommon("time")}:{" "}
                  {formatNumber(totalTime, locale)} {tCommon("minutes")}
                </Badge>
              </div>
            }
          >
            <DataTable
              columns={columns}
              rows={historyRows}
              getRowId={(row) => row.submission.id}
              caption={t("examHistoryTitle")}
              emptyTitle={t("noExamHistory")}
              emptyDescription={t("noExamHistoryHint")}
            />
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={t("profileTitle")} description={t("profileDesc")}>
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="bg-primary/10 text-primary inline-flex size-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
              >
                {getInitials(student.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{student.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {student.email}
                </p>
                <div className="mt-1">
                  <StatusBadge status={student.status} group="studentStatus" />
                </div>
              </div>
            </div>

            <dl className="mt-3 divide-y divide-border/50 border-t border-border/60 pt-2">
              <InfoRow label={t("studentId")}>
                <span className="font-mono text-xs">{student.id}</span>
              </InfoRow>
              <InfoRow label={t("email")}>
                <span className="break-all">{student.email}</span>
              </InfoRow>
              <InfoRow label={t("phone")}>{student.phone}</InfoRow>
              <InfoRow label={t("level")}>
                {nodeName(academicNodes, student.levelId, locale)}
              </InfoRow>
              <InfoRow label={t("class")}>
                {nodeName(academicNodes, student.classId, locale)}
              </InfoRow>
              <InfoRow label={t("group")}>
                {nodeName(academicNodes, student.groupId, locale)}
              </InfoRow>
              <InfoRow label={t("signInMethod")}>
                {t(student.authProvider === "google" ? "google" : "emailPassword")}
              </InfoRow>
              <InfoRow label={t("emailVerified")}>
                <Badge
                  variant={student.emailVerified ? "success" : "warning"}
                >
                  {student.emailVerified ? t("verified") : t("notVerified")}
                </Badge>
              </InfoRow>
              <InfoRow label={t("registered")}>
                {formatDate(student.joinedAt, locale)}
              </InfoRow>
              <InfoRow label={t("lastSeen")}>
                {formatDateTime(student.lastActive, locale)}
              </InfoRow>
            </dl>
          </Panel>

          <Panel
            title={t("accountAccess")}
            description={t("accountAccessDesc")}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-2.5">
                <span className="text-xs text-muted-foreground">
                  {t("accountStatus")}
                </span>
                <StatusBadge status={student.status} group="studentStatus" />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-2.5">
                <span className="text-xs text-muted-foreground">
                  {t("role")}
                </span>
                <span className="text-xs font-medium">{t("roleStudent")}</span>
              </div>
              <Button
                variant={isSuspended ? "default" : "destructive"}
                className="w-full gap-1.5"
                onClick={() => setConfirmOpen(true)}
              >
                {isSuspended ? (
                  <UserCheckIcon aria-hidden="true" />
                ) : (
                  <BanIcon aria-hidden="true" />
                )}
                {isSuspended ? t("reactivate") : t("suspend")}
              </Button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {t("auditHint")} {t("securityNote")}
              </p>
            </div>
          </Panel>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border/70 bg-card p-3">
              <p className="text-[11px] text-muted-foreground">
                {t("bestScore")}
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">
                {studentSubmissions.length > 0
                  ? formatPercent(
                      Math.max(
                        ...studentSubmissions.map((item) => item.percentage),
                      ),
                      locale,
                    )
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-border/70 bg-card p-3">
              <p className="text-[11px] text-muted-foreground">
                {t("flags")}
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">
                {formatNumber(flaggedCount, locale)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={isSuspended ? t("reactivateTitle") : t("suspendTitle")}
        description={
          isSuspended
            ? t("reactivateDesc", { name: student.name })
            : t("suspendDesc", { name: student.name })
        }
        confirmLabel={isSuspended ? t("reactivate") : t("suspend")}
        destructive={!isSuspended}
        onConfirm={handleToggleStatus}
      />

      {messageOpen ? (
        <StudentMessageDialog
          studentName={student.name}
          open={messageOpen}
          onOpenChange={setMessageOpen}
        />
      ) : null}
    </div>
  );
}
