"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  BanIcon,
  DownloadIcon,
  EyeIcon,
  MessageSquareIcon,
  TrendingUpIcon,
  UserCheckIcon,
  UserPlusIcon,
  UsersIcon,
  UserXIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ActionMenu } from "@/components/admin/ui/action-menu";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Pagination } from "@/components/admin/ui/pagination";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { PageSkeleton } from "@/components/admin/ui/states";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { StudentMessageDialog } from "@/components/admin/students/message-dialog";
import { Button } from "@/components/ui/button";
import { usePagination } from "@/hooks/use-pagination";
import {
  downloadCsv,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  getInitials,
  localized,
} from "@/lib/admin/format";
import { nodeName, searchText } from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import { ADMIN_NOW } from "@/lib/admin/time";
import type { Student, StudentStatus } from "@/lib/admin/types";

const PAGE_SIZE = 10;

type StatusChange = { student: Student; next: StudentStatus };

export default function StudentsPage() {
  const t = useTranslations("Admin.students");
  const tCommon = useTranslations("Admin.common");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const { hydrated, students, academicNodes, setStudentStatus } =
    useAdminStore();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [levelId, setLevelId] = useState("all");
  const [classId, setClassId] = useState("all");
  const [messageTarget, setMessageTarget] = useState<Student | null>(null);
  const [statusChange, setStatusChange] = useState<StatusChange | null>(null);

  const levels = useMemo(
    () => academicNodes.filter((node) => node.kind === "level"),
    [academicNodes],
  );
  const classes = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          node.kind === "class" &&
          (levelId === "all" || node.parentId === levelId),
      ),
    [academicNodes, levelId],
  );

  const stats = useMemo(() => {
    const weekAgo = ADMIN_NOW - 7 * 86_400_000;
    const activeWeek = students.filter(
      (student) =>
        student.status === "active" &&
        new Date(student.lastActive).getTime() >= weekAgo,
    ).length;
    const suspended = students.filter(
      (student) => student.status === "suspended",
    ).length;
    const avgScore =
      students.length > 0
        ? students.reduce((sum, student) => sum + student.avgScore, 0) /
          students.length
        : 0;
    return { activeWeek, suspended, avgScore };
  }, [students]);

  const filterKey = `${search}|${status}|${levelId}|${classId}`;

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return students
      .filter((student) => {
        if (status !== "all" && student.status !== status) return false;
        if (levelId !== "all" && student.levelId !== levelId) return false;
        if (classId !== "all" && student.classId !== classId) return false;
        if (query) {
          const haystack = searchText(
            student.name,
            student.email,
            student.id,
            student.phone,
          );
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime(),
      );
  }, [classId, levelId, search, status, students]);

  const pagination = usePagination(filtered, PAGE_SIZE, filterKey);

  const activeFilterCount = [
    search.trim(),
    status !== "all" ? status : "",
    levelId !== "all" ? levelId : "",
    classId !== "all" ? classId : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setLevelId("all");
    setClassId("all");
  };

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const handleExport = () => {
    downloadCsv(
      "shunno-students.csv",
      filtered.map((student) => ({
        id: student.id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        level: nodeName(academicNodes, student.levelId, "en"),
        class: nodeName(academicNodes, student.classId, "en"),
        status: student.status,
        exams_taken: student.examsTaken,
        avg_score: student.avgScore,
        streak: student.streak,
        joined_at: student.joinedAt,
        last_active: student.lastActive,
      })),
    );
    toast.success(tCommon("exportSuccess"), {
      description: tCommon("exportSuccessHint"),
    });
  };

  const columns: DataTableColumn<Student>[] = [
    {
      id: "student",
      header: t("tableStudent"),
      sortable: true,
      sortValue: (row) => row.name,
      className: "min-w-[220px]",
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="bg-primary/10 text-primary inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
          >
            {getInitials(row.name)}
          </span>
          <div className="min-w-0 space-y-0.5">
            <Link
              href={`/admin/students/${row.id}`}
              className="block truncate text-sm font-medium outline-none hover:text-primary focus-visible:underline"
            >
              {row.name}
            </Link>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.email}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground">
              {row.id}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "class",
      header: t("tableClass"),
      sortable: true,
      sortValue: (row) =>
        `${nodeName(academicNodes, row.levelId, "en")} ${nodeName(academicNodes, row.classId, "en")}`,
      className: "min-w-[130px]",
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium">
            {nodeName(academicNodes, row.classId, locale) !== "—"
              ? nodeName(academicNodes, row.classId, locale)
              : nodeName(academicNodes, row.levelId, locale)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {nodeName(academicNodes, row.levelId, locale)}
            {row.groupId
              ? ` · ${nodeName(academicNodes, row.groupId, locale)}`
              : ""}
          </p>
        </div>
      ),
    },
    {
      id: "exams",
      header: t("tableExams"),
      sortable: true,
      sortValue: (row) => row.examsTaken,
      align: "right",
      cell: (row) => (
        <span className="text-xs font-medium tabular-nums">
          {formatNumber(row.examsTaken, locale)}
        </span>
      ),
    },
    {
      id: "avgScore",
      header: t("tableAvgScore"),
      sortable: true,
      sortValue: (row) => row.avgScore,
      align: "right",
      cell: (row) => (
        <span className="text-xs font-medium tabular-nums">
          {formatPercent(row.avgScore, locale)}
        </span>
      ),
    },
    {
      id: "lastActive",
      header: t("tableLastActive"),
      sortable: true,
      sortValue: (row) => new Date(row.lastActive).getTime(),
      className: "min-w-[130px]",
      cell: (row) => (
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">
          {formatDateTime(row.lastActive, locale)}
        </span>
      ),
    },
    {
      id: "status",
      header: t("tableStatus"),
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => (
        <StatusBadge status={row.status} group="studentStatus" />
      ),
    },
    {
      id: "joined",
      header: t("tableJoined"),
      sortable: true,
      sortValue: (row) => new Date(row.joinedAt).getTime(),
      className: "min-w-[110px]",
      cell: (row) => (
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">
          {formatDate(row.joinedAt, locale)}
        </span>
      ),
    },
    {
      id: "actions",
      header: t("tableActions"),
      align: "right",
      headerClassName: "w-12",
      cell: (row) => (
        <ActionMenu
          label={tCommon("moreActions")}
          items={[
            {
              label: t("view"),
              icon: EyeIcon,
              href: `/admin/students/${row.id}`,
            },
            {
              label: t("sendMessage"),
              icon: MessageSquareIcon,
              onSelect: () => setMessageTarget(row),
            },
            row.status === "suspended"
              ? {
                  label: t("reactivate"),
                  icon: UserCheckIcon,
                  separatorBefore: true,
                  onSelect: () =>
                    setStatusChange({ student: row, next: "active" }),
                }
              : {
                  label: t("suspend"),
                  icon: BanIcon,
                  variant: "destructive" as const,
                  separatorBefore: true,
                  onSelect: () =>
                    setStatusChange({ student: row, next: "suspended" }),
                },
          ]}
        />
      ),
    },
  ];

  const suspendMode = statusChange?.next === "suspended";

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
          label={t("totalStudents")}
          value={formatNumber(students.length, locale)}
          hint={t("tableStudent")}
          icon={UsersIcon}
          accent="primary"
        />
        <StatCard
          label={t("activeWeek")}
          value={formatNumber(stats.activeWeek, locale)}
          hint={t("lastActive")}
          icon={UserCheckIcon}
          accent="emerald"
        />
        <StatCard
          label={t("suspended")}
          value={formatNumber(stats.suspended, locale)}
          hint={t("suspendedHint")}
          icon={UserXIcon}
          accent="amber"
        />
        <StatCard
          label={t("avgScore")}
          value={formatPercent(stats.avgScore, locale)}
          hint={t("avgScoreHint")}
          icon={TrendingUpIcon}
          accent="violet"
        />
      </div>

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
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: tCommon("allStatuses") },
            { value: "active", label: tEnums("studentStatus.active") },
            { value: "suspended", label: tEnums("studentStatus.suspended") },
            { value: "invited", label: tEnums("studentStatus.invited") },
          ]}
          ariaLabel={t("filterStatus")}
          className="w-full sm:w-36"
        />
        <FilterSelect
          value={levelId}
          onChange={(value) => {
            setLevelId(value);
            setClassId("all");
          }}
          options={[
            { value: "all", label: tCommon("allLevels") },
            ...levels.map((node) => ({
              value: node.id,
              label: localized(node.name, locale),
            })),
          ]}
          ariaLabel={t("filterLevel")}
          className="w-full sm:w-44"
        />
        <FilterSelect
          value={classId}
          onChange={setClassId}
          options={[
            { value: "all", label: tCommon("allClasses") },
            ...classes.map((node) => ({
              value: node.id,
              label: localized(node.name, locale),
            })),
          ]}
          ariaLabel={t("filterClass")}
          className="w-full sm:w-36"
        />
      </FilterBar>

      <Panel flush>
        <DataTable
          columns={columns}
          rows={pagination.pageItems}
          getRowId={(row) => row.id}
          caption={t("title")}
          emptyTitle={
            activeFilterCount > 0 ? t("noStudentsFiltered") : t("noStudents")
          }
          emptyDescription={
            activeFilterCount > 0
              ? t("noStudentsFilteredHint")
              : t("noStudentsHint")
          }
          emptyAction={
            activeFilterCount > 0 ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                {tCommon("clearSelection")}
              </Button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <UserPlusIcon aria-hidden="true" className="size-3.5" />
                {t("noStudentsHint")}
              </span>
            )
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

      <ConfirmDialog
        open={Boolean(statusChange)}
        onOpenChange={(open) => {
          if (!open) setStatusChange(null);
        }}
        title={suspendMode ? t("suspendTitle") : t("reactivateTitle")}
        description={
          statusChange
            ? suspendMode
              ? t("suspendDesc", { name: statusChange.student.name })
              : t("reactivateDesc", { name: statusChange.student.name })
            : ""
        }
        confirmLabel={
          suspendMode ? t("suspend") : t("reactivate")
        }
        destructive={suspendMode}
        onConfirm={() => {
          if (!statusChange) return;
          setStudentStatus(statusChange.student.id, statusChange.next);
          toast.success(
            suspendMode ? t("suspendSuccess") : t("reactivateSuccess"),
          );
          setStatusChange(null);
        }}
      />

      {messageTarget ? (
        <StudentMessageDialog
          studentName={messageTarget.name}
          open={Boolean(messageTarget)}
          onOpenChange={(open) => {
            if (!open) setMessageTarget(null);
          }}
        />
      ) : null}
    </div>
  );
}
