"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArchiveIcon,
  CircleCheckIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ActionMenu } from "@/components/admin/ui/action-menu";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/admin/ui/data-table";
import {
  FilterBar,
  FilterSelect,
  SearchInput,
} from "@/components/admin/ui/filters";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Pagination } from "@/components/admin/ui/pagination";
import { Panel } from "@/components/admin/ui/panel";
import {
  DifficultyBadge,
  StatusBadge,
} from "@/components/admin/ui/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  AdminAcademics,
  AdminQuestion,
  AdminQuestionInput,
  AdminQuestionStatus,
  PaginationMeta,
} from "@/lib/api/types";
import {
  DashboardApiError,
  deleteAdminQuestion,
  fetchAdminAcademics,
  fetchAdminQuestions,
  updateAdminQuestion,
  type AdminQuestionQuery,
} from "@/lib/dashboard-api";
import {
  downloadCsv,
  formatDate,
} from "@/lib/admin/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const EXPORT_PAGE_SIZE = 100;
const QUESTION_STATUSES: AdminQuestionStatus[] = [
  "active",
  "inactive",
  "draft",
  "review",
  "published",
  "archived",
];
const QUESTION_TYPES = [
  "mcq",
  "single_choice",
  "multiple_choice",
  "true_false",
] as const;

type QuestionCounts = {
  total: number;
  published: number;
  review: number;
  draft: number;
  archived: number;
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof DashboardApiError && error.message) {
    return error.message;
  }
  return fallback;
}

function toAdminQuestionInput(
  question: AdminQuestion,
  overrides: Partial<AdminQuestionInput> = {},
): AdminQuestionInput {
  return {
    classId: question.classId,
    subjectId: question.subjectId,
    chapterId: question.chapterId,
    type: question.type,
    question: question.question,
    options: question.options,
    correctIndexes: question.correctIndexes,
    explanation: question.explanation,
    difficulty: question.difficulty,
    marks: question.marks,
    ...(question.code ? { code: question.code } : {}),
    tags: question.tags,
    ...overrides,
  };
}

async function fetchAllFilteredQuestions(
  filters: AdminQuestionQuery,
): Promise<AdminQuestion[]> {
  const collected: AdminQuestion[] = [];
  const maxPages = 50;

  for (let page = 1; page <= maxPages; page += 1) {
    const result = await fetchAdminQuestions({
      ...filters,
      page,
      limit: EXPORT_PAGE_SIZE,
    });
    collected.push(...result.data);
    if (!result.meta.hasNextPage) {
      break;
    }
  }

  return collected;
}

export default function QuestionsPage() {
  const t = useTranslations("Admin.questions");
  const tCommon = useTranslations("Admin.common");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();

  const [academics, setAcademics] = useState<AdminAcademics | null>(null);
  const [academicsFailed, setAcademicsFailed] = useState(false);
  const [academicsReloadKey, setAcademicsReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [classId, setClassId] = useState("all");
  const [subjectId, setSubjectId] = useState("all");
  const [chapterId, setChapterId] = useState("all");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [loaded, setLoaded] = useState<{
    key: string;
    rows: AdminQuestion[];
    meta: PaginationMeta;
  } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [counts, setCounts] = useState<QuestionCounts | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [previewQuestion, setPreviewQuestion] = useState<AdminQuestion | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<AdminQuestion | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === debouncedSearch) {
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  useEffect(() => {
    let cancelled = false;
    fetchAdminAcademics()
      .then((result) => {
        if (cancelled) return;
        setAcademics(result);
        setAcademicsFailed(false);
      })
      .catch(() => {
        if (!cancelled) setAcademicsFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [academicsReloadKey]);

  const filters = useMemo<AdminQuestionQuery>(
    () => ({
      q: debouncedSearch || undefined,
      classId: classId !== "all" ? classId : undefined,
      subjectId: subjectId !== "all" ? subjectId : undefined,
      chapterId: chapterId !== "all" ? chapterId : undefined,
      status: status !== "all" ? status : undefined,
      type: type !== "all" ? type : undefined,
      difficulty: difficulty !== "all" ? difficulty : undefined,
    }),
    [
      chapterId,
      classId,
      debouncedSearch,
      difficulty,
      status,
      subjectId,
      type,
    ],
  );

  const query = useMemo<AdminQuestionQuery>(
    () => ({ ...filters, page, limit: PAGE_SIZE }),
    [filters, page],
  );

  const requestKey = `${JSON.stringify(query)}|${reloadKey}`;

  useEffect(() => {
    let cancelled = false;

    fetchAdminQuestions(query)
      .then((result) => {
        if (cancelled) return;
        setLoaded({ key: requestKey, rows: result.data, meta: result.meta });
        setFailedKey(null);
      })
      .catch(() => {
        if (!cancelled) setFailedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [query, requestKey]);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchAdminQuestions({ limit: 1 }),
      fetchAdminQuestions({ limit: 1, status: "published" }),
      fetchAdminQuestions({ limit: 1, status: "review" }),
      fetchAdminQuestions({ limit: 1, status: "draft" }),
      fetchAdminQuestions({ limit: 1, status: "archived" }),
    ])
      .then(([total, published, review, draft, archived]) => {
        if (cancelled) return;
        setCounts({
          total: total.meta.total,
          published: published.meta.total,
          review: review.meta.total,
          draft: draft.meta.total,
          archived: archived.meta.total,
        });
      })
      .catch(() => {
        // Summary cards keep their last known values when counts fail.
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const listLoading = loaded?.key !== requestKey && failedKey !== requestKey;
  const listError = failedKey === requestKey;
  const rows = useMemo(
    () => (loaded?.key === requestKey ? loaded.rows : []),
    [loaded, requestKey],
  );
  const meta = loaded?.key === requestKey ? loaded.meta : null;

  const classes = useMemo(() => academics?.classes ?? [], [academics]);
  const subjects = useMemo(
    () => (academics?.subjects ?? []).filter((subject) =>
      classId === "all" ? true : subject.classId === classId,
    ),
    [academics, classId],
  );
  const subjectClassById = useMemo(() => {
    const map = new Map<string, string>();
    for (const subject of academics?.subjects ?? []) {
      map.set(subject.id, subject.classId);
    }
    return map;
  }, [academics]);
  const chapters = useMemo(
    () =>
      (academics?.chapters ?? []).filter((chapter) => {
        if (subjectId !== "all") {
          return chapter.subjectId === subjectId;
        }
        if (classId !== "all") {
          return subjectClassById.get(chapter.subjectId) === classId;
        }
        return true;
      }),
    [academics, classId, subjectClassById, subjectId],
  );

  const visibleSelectedIds = useMemo(
    () =>
      new Set(rows.filter((row) => selectedIds.has(row.id)).map((row) => row.id)),
    [rows, selectedIds],
  );
  const selectedCount = visibleSelectedIds.size;

  const activeFilterCount = [
    search.trim(),
    classId !== "all" ? classId : "",
    subjectId !== "all" ? subjectId : "",
    chapterId !== "all" ? chapterId : "",
    status !== "all" ? status : "",
    type !== "all" ? type : "",
    difficulty !== "all" ? difficulty : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setClassId("all");
    setSubjectId("all");
    setChapterId("all");
    setStatus("all");
    setType("all");
    setDifficulty("all");
    setPage(1);
  };

  const refresh = () => {
    setReloadKey((current) => current + 1);
  };

  const retryList = () => {
    setFailedKey(null);
    refresh();
  };

  const handleStatusChange = async (
    question: AdminQuestion,
    nextStatus: AdminQuestionStatus,
    successMessage: string,
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await updateAdminQuestion(
        question.id,
        toAdminQuestionInput(question, { status: nextStatus }),
      );
      setLoaded((current) =>
        current
          ? {
              ...current,
              rows: current.rows.map((row) =>
                row.id === updated.id ? updated : row,
              ),
            }
          : current,
      );
      toast.success(successMessage);
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, t("actionError")));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (question: AdminQuestion) => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteAdminQuestion(question.id);
      setSelectedIds((current) => {
        const next = new Set(current);
        next.delete(question.id);
        return next;
      });
      if (rows.length === 1 && page > 1) {
        setPage(page - 1);
      }
      toast.success(t("deleteSuccess"));
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, t("actionError")));
    } finally {
      setBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    const ids = [...visibleSelectedIds];
    if (ids.length === 0 || busy) return;
    setBusy(true);
    let deleted = 0;
    let firstError: unknown = null;
    for (const id of ids) {
      try {
        await deleteAdminQuestion(id);
        deleted += 1;
      } catch (error) {
        if (!firstError) firstError = error;
      }
    }
    setSelectedIds(new Set());
    if (ids.length >= rows.length && page > 1) {
      setPage(page - 1);
    }
    if (deleted > 0) {
      toast.success(t("bulkDeleteSuccess", { count: deleted }));
    }
    if (firstError) {
      toast.error(getErrorMessage(firstError, t("actionError")));
    }
    setBusy(false);
    refresh();
  };

  const handleBulkStatus = async (
    nextStatus: AdminQuestionStatus,
    successMessage: (count: number) => string,
  ) => {
    const targets = rows.filter((row) => visibleSelectedIds.has(row.id));
    if (targets.length === 0 || busy) return;
    setBusy(true);
    let updated = 0;
    let firstError: unknown = null;
    for (const target of targets) {
      try {
        await updateAdminQuestion(
          target.id,
          toAdminQuestionInput(target, { status: nextStatus }),
        );
        updated += 1;
      } catch (error) {
        if (!firstError) firstError = error;
      }
    }
    setSelectedIds(new Set());
    if (updated > 0) {
      toast.success(successMessage(updated));
    }
    if (firstError) {
      toast.error(getErrorMessage(firstError, t("actionError")));
    }
    setBusy(false);
    refresh();
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const all = await fetchAllFilteredQuestions(filters);
      if (all.length === 0) {
        toast.info(t("exportEmpty"));
        return;
      }
      downloadCsv(
        "shunno-questions.csv",
        all.map((question) => ({
          code: question.code ?? "",
          type: question.type,
          question: question.question,
          options: question.options.join(" | "),
          correct_indexes: question.correctIndexes.join(","),
          explanation: question.explanation,
          class: question.className,
          subject: question.subjectName,
          chapter: question.chapterName ?? "",
          difficulty: question.difficulty,
          marks: question.marks,
          status: question.status,
          tags: question.tags.join(" "),
          updated_at: question.updatedAt ?? "",
        })),
      );
      toast.success(tCommon("exportSuccess"), {
        description: tCommon("exportSuccessHint"),
      });
    } catch (error) {
      toast.error(getErrorMessage(error, t("exportError")));
    } finally {
      setExporting(false);
    }
  };

  const columns: DataTableColumn<AdminQuestion>[] = [
    {
      id: "question",
      header: t("tableQuestion"),
      sortable: true,
      sortValue: (row) => row.code ?? row.question,
      className: "max-w-[380px] min-w-[260px]",
      cell: (row) => (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {row.code ? (
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {row.code}
              </span>
            ) : null}
            {row.tags.slice(0, 2).map((tag) => (
              <span key={tag} className="text-[10px] text-muted-foreground">
                #{tag}
              </span>
            ))}
          </div>
          <Link
            href={`/admin/questions/${row.id}`}
            className="line-clamp-2 text-sm leading-snug font-medium outline-none hover:text-primary focus-visible:underline"
          >
            {row.question}
          </Link>
        </div>
      ),
    },
    {
      id: "type",
      header: t("tableType"),
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {tEnums(`questionType.${row.type}`)}
        </span>
      ),
    },
    {
      id: "organization",
      header: t("tableOrganization"),
      className: "min-w-[160px]",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="text-xs font-medium">{row.subjectName}</p>
          <p className="text-[11px] text-muted-foreground">
            {[row.className, row.chapterName].filter(Boolean).join(" · ") ||
              "—"}
          </p>
        </div>
      ),
    },
    {
      id: "difficulty",
      header: t("tableDifficulty"),
      sortable: true,
      sortValue: (row) => row.difficulty,
      cell: (row) => <DifficultyBadge difficulty={row.difficulty} />,
    },
    {
      id: "marks",
      header: t("tableMarks"),
      align: "right",
      sortable: true,
      sortValue: (row) => row.marks,
      cell: (row) => (
        <span className="text-xs tabular-nums">{row.marks}</span>
      ),
    },
    {
      id: "status",
      header: t("tableStatus"),
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => (
        <StatusBadge status={row.status} group="questionStatus" />
      ),
    },
    {
      id: "updated",
      header: t("tableUpdated"),
      sortable: true,
      sortValue: (row) => row.updatedAt ?? "",
      cell: (row) => (
        <span className="text-xs whitespace-nowrap text-muted-foreground">
          {row.updatedAt ? formatDate(row.updatedAt, locale) : "—"}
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
          label={t("moreActions")}
          items={[
            {
              label: t("preview"),
              icon: EyeIcon,
              onSelect: () => setPreviewQuestion(row),
            },
            {
              label: t("edit"),
              icon: PencilIcon,
              href: `/admin/questions/${row.id}`,
            },
            ...(row.status !== "published"
              ? [
                  {
                    label: t("publish"),
                    icon: CircleCheckIcon,
                    disabled: busy,
                    onSelect: () => {
                      void handleStatusChange(
                        row,
                        "published",
                        t("publishSuccess"),
                      );
                    },
                  },
                ]
              : []),
            ...(row.status === "published" || row.status === "review"
              ? [
                  {
                    label: t("unpublish"),
                    icon: FileTextIcon,
                    disabled: busy,
                    onSelect: () => {
                      void handleStatusChange(
                        row,
                        "draft",
                        t("unpublishSuccess"),
                      );
                    },
                  },
                ]
              : []),
            ...(row.status !== "archived"
              ? [
                  {
                    label: t("archive"),
                    icon: ArchiveIcon,
                    disabled: busy,
                    onSelect: () => {
                      void handleStatusChange(
                        row,
                        "archived",
                        t("archiveSuccess"),
                      );
                    },
                  },
                ]
              : []),
            {
              label: t("delete"),
              icon: Trash2Icon,
              variant: "destructive" as const,
              separatorBefore: true,
              disabled: busy,
              onSelect: () => setDeleteTarget(row),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => void handleExport()}
              disabled={exporting || listLoading}
            >
              <DownloadIcon aria-hidden="true" />
              {t("export")}
            </Button>
            <Link
              href="/admin/questions/new"
              className={buttonVariants({
                size: "sm",
                className: "h-9 gap-1.5",
              })}
            >
              <PlusIcon aria-hidden="true" />
              {t("new")}
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {(
          [
            ["total", counts?.total],
            ["published", counts?.published],
            ["review", counts?.review],
            ["drafts", counts?.draft],
            ["archived", counts?.archived],
          ] as const
        ).map(([key, value]) => (
          <div
            key={key}
            className="rounded-xl border border-border/70 bg-card px-4 py-3 shadow-sm"
          >
            <p className="text-[11px] font-medium text-muted-foreground">
              {t(key)}
            </p>
            <p className="mt-0.5 text-xl font-semibold tracking-tight tabular-nums">
              {value ?? "—"}
            </p>
          </div>
        ))}
      </div>

      {academicsFailed ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2 text-xs text-amber-800 dark:text-amber-200"
        >
          <span>{t("academicsError")}</span>
          <Button
            variant="outline"
            size="sm"
            className="h-7"
            onClick={() => setAcademicsReloadKey((current) => current + 1)}
          >
            {tActions("retry")}
          </Button>
        </div>
      ) : null}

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
              {t("clearFilters")}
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
          ariaLabel={t("searchHint")}
          className="sm:w-64"
        />
        <FilterSelect
          value={classId}
          onChange={(value) => {
            setClassId(value);
            setSubjectId("all");
            setChapterId("all");
            setPage(1);
          }}
          options={[
            { value: "all", label: tCommon("allClasses") },
            ...classes.map((item) => ({
              value: item.id,
              label: item.name,
            })),
          ]}
          ariaLabel={t("filterClass")}
          className="w-full sm:w-44"
        />
        <FilterSelect
          value={subjectId}
          onChange={(value) => {
            setSubjectId(value);
            setChapterId("all");
            setPage(1);
          }}
          options={[
            { value: "all", label: tCommon("allSubjects") },
            ...subjects.map((item) => ({
              value: item.id,
              label: item.name,
            })),
          ]}
          ariaLabel={t("filterSubject")}
          className="w-full sm:w-44"
        />
        <FilterSelect
          value={chapterId}
          onChange={(value) => {
            setChapterId(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: tCommon("all") },
            ...chapters.map((item) => ({
              value: item.id,
              label: item.name,
            })),
          ]}
          ariaLabel={t("filterChapter")}
          className="w-full sm:w-44"
        />
        <FilterSelect
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: tCommon("allStatuses") },
            ...QUESTION_STATUSES.map((item) => ({
              value: item,
              label: tEnums(`questionStatus.${item}`),
            })),
          ]}
          ariaLabel={t("filterStatus")}
          className="w-full sm:w-40"
        />
        <FilterSelect
          value={type}
          onChange={(value) => {
            setType(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: tCommon("allTypes") },
            ...QUESTION_TYPES.map((item) => ({
              value: item,
              label: tEnums(`questionType.${item}`),
            })),
          ]}
          ariaLabel={t("filterType")}
          className="w-full sm:w-44"
        />
        <FilterSelect
          value={difficulty}
          onChange={(value) => {
            setDifficulty(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: tCommon("allDifficulties") },
            { value: "easy", label: tEnums("difficulty.easy") },
            { value: "medium", label: tEnums("difficulty.medium") },
            { value: "hard", label: tEnums("difficulty.hard") },
          ]}
          ariaLabel={t("filterDifficulty")}
          className="w-full sm:w-36 lg:w-40"
        />
      </FilterBar>

      {selectedCount > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/[0.05] px-3 py-2.5">
          <span className="mr-1 text-xs font-semibold tabular-nums">
            {t("selected", { count: selectedCount })}
          </span>
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5"
            disabled={busy}
            onClick={() =>
              void handleBulkStatus("published", (count) =>
                t("bulkPublishSuccess", { count }),
              )
            }
          >
            <CircleCheckIcon aria-hidden="true" />
            {t("bulkPublish")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5"
            disabled={busy}
            onClick={() =>
              void handleBulkStatus("archived", (count) =>
                t("bulkArchiveSuccess", { count }),
              )
            }
          >
            <ArchiveIcon aria-hidden="true" />
            {t("bulkArchive")}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="h-8 gap-1.5"
            disabled={busy}
            onClick={() => setBulkDeleteOpen(true)}
          >
            <Trash2Icon aria-hidden="true" />
            {t("bulkDelete")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-8"
            onClick={() => setSelectedIds(new Set())}
          >
            {t("clearSelection")}
          </Button>
        </div>
      ) : null}

      <Panel flush>
        <DataTable
          columns={columns}
          rows={rows}
          getRowId={(row) => row.id}
          selectable
          selectedIds={visibleSelectedIds}
          onSelectionChange={setSelectedIds}
          caption={t("title")}
          loading={listLoading}
          error={listError}
          onRetry={retryList}
          emptyTitle={
            activeFilterCount > 0 ? t("noQuestionsFiltered") : t("noQuestions")
          }
          emptyDescription={
            activeFilterCount > 0
              ? t("noQuestionsFilteredHint")
              : t("noQuestionsHint")
          }
          emptyAction={
            activeFilterCount > 0 ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                {t("clearFilters")}
              </Button>
            ) : (
              <Link
                href="/admin/questions/new"
                className={buttonVariants({
                  size: "sm",
                  className: "gap-1.5",
                })}
              >
                <PlusIcon aria-hidden="true" />
                {t("new")}
              </Link>
            )
          }
        />
        {!listLoading && !listError && meta && meta.total > 0 ? (
          <Pagination
            page={meta.page}
            pageCount={Math.max(meta.totalPages, 1)}
            total={meta.total}
            pageSize={meta.limit}
            onPageChange={(nextPage) => {
              setSelectedIds(new Set());
              setPage(nextPage);
            }}
          />
        ) : null}
      </Panel>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("deleteTitle")}
        description={t("deleteDesc")}
        confirmLabel={tActions("delete")}
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          setDeleteTarget(null);
          void handleDelete(target);
        }}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={t("confirmBulkDeleteTitle")}
        description={t("confirmBulkDeleteDesc", { count: selectedCount })}
        confirmLabel={tActions("delete")}
        destructive
        onConfirm={() => {
          void handleBulkDelete();
        }}
      />

      <Dialog
        open={Boolean(previewQuestion)}
        onOpenChange={(open) => {
          if (!open) setPreviewQuestion(null);
        }}
      >
        <DialogPopup className="max-w-2xl">
          {previewQuestion ? (
            <>
              <DialogHeader>
                <DialogTitle>{t("previewTitle")}</DialogTitle>
                <DialogDescription>
                  {previewQuestion.code ? `${previewQuestion.code} · ` : ""}
                  {tEnums(`questionType.${previewQuestion.type}`)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <DifficultyBadge difficulty={previewQuestion.difficulty} />
                  <StatusBadge
                    status={previewQuestion.status}
                    group="questionStatus"
                  />
                  <span className="text-[11px] text-muted-foreground">
                    {tCommon("marks")}: {previewQuestion.marks}
                  </span>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
                  <p className="text-sm leading-relaxed font-medium">
                    {previewQuestion.question}
                  </p>
                </div>

                <ul className="space-y-2">
                  {previewQuestion.options.map((option, index) => {
                    const correct =
                      previewQuestion.correctIndexes.includes(index);
                    return (
                      <li
                        key={`${previewQuestion.id}-${index}`}
                        className={cn(
                          "flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm",
                          correct
                            ? "border-emerald-500/40 bg-emerald-500/[0.07]"
                            : "border-border/70",
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                            correct
                              ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "text-muted-foreground",
                          )}
                        >
                          {String.fromCharCode(65 + index)}
                        </span>
                        <span className="min-w-0 flex-1 leading-relaxed">
                          {option}
                        </span>
                        {correct ? (
                          <span className="shrink-0 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                            {t("correctOption")}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>

                {previewQuestion.explanation ? (
                  <div className="space-y-1 rounded-xl border border-border/70 p-3">
                    <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      {t("explanationLabel")}
                    </p>
                    <p className="text-xs leading-relaxed">
                      {previewQuestion.explanation}
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                  <span>{previewQuestion.className}</span>
                  <span>·</span>
                  <span>{previewQuestion.subjectName}</span>
                  {previewQuestion.chapterName ? (
                    <>
                      <span>·</span>
                      <span>{previewQuestion.chapterName}</span>
                    </>
                  ) : null}
                  {previewQuestion.tags.length > 0 ? (
                    <>
                      <span>·</span>
                      <span>
                        {previewQuestion.tags
                          .map((tag) => `#${tag}`)
                          .join(" ")}
                      </span>
                    </>
                  ) : null}
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setPreviewQuestion(null)}
                >
                  {tActions("close")}
                </Button>
                <Link
                  href={`/admin/questions/${previewQuestion.id}`}
                  className={buttonVariants({
                    size: "sm",
                    className: "h-8 gap-1.5",
                  })}
                  onClick={() => setPreviewQuestion(null)}
                >
                  <PencilIcon aria-hidden="true" />
                  {t("edit")}
                </Link>
              </DialogFooter>
            </>
          ) : null}
        </DialogPopup>
      </Dialog>
    </div>
  );
}
