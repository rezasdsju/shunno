"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArchiveIcon,
  CircleCheckIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ActionMenu } from "@/components/admin/ui/action-menu";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { Field } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Pagination } from "@/components/admin/ui/pagination";
import { Panel } from "@/components/admin/ui/panel";
import { PageSkeleton } from "@/components/admin/ui/states";
import { DifficultyBadge, StatusBadge } from "@/components/admin/ui/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { usePagination } from "@/hooks/use-pagination";
import {
  downloadCsv,
  formatDate,
  localized,
} from "@/lib/admin/format";
import { parseQuestionsImport } from "@/lib/admin/question-import";
import { CURRENT_ADMIN } from "@/lib/admin/seed";
import { getNodePath, searchText } from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import type { Question } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const SUBJECT_KINDS = new Set(["subject", "bcs", "department", "admission", "job"]);
const PAGE_SIZE = 8;

export default function QuestionsPage() {
  const t = useTranslations("Admin.questions");
  const tCommon = useTranslations("Admin.common");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const tEditor = useTranslations("Admin.questionEditor");
  const locale = useLocale();
  const store = useAdminStore();
  const {
    hydrated,
    questions,
    academicNodes,
    addQuestions,
    deleteQuestion,
    duplicateQuestion,
    setQuestionStatus,
  } = store;

  const [search, setSearch] = useState("");
  const [levelId, setLevelId] = useState("all");
  const [subjectId, setSubjectId] = useState("all");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [chapterId, setChapterId] = useState("all");
  const [examCategoryId, setExamCategoryId] = useState("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importFileName, setImportFileName] = useState("");

  const levels = useMemo(
    () => academicNodes.filter((node) => node.kind === "level"),
    [academicNodes],
  );
  const subjects = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          SUBJECT_KINDS.has(node.kind) &&
          (levelId === "all" ||
            getNodePath(academicNodes, node.id).some((item) => item.id === levelId)),
      ),
    [academicNodes, levelId],
  );
  const chapters = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          node.kind === "chapter" &&
          (subjectId === "all" ||
            getNodePath(academicNodes, node.id).some((item) => item.id === subjectId)),
      ),
    [academicNodes, subjectId],
  );
  const examCategories = useMemo(
    () =>
      academicNodes.filter((node) =>
        ["admission", "job", "bcs"].includes(node.kind),
      ),
    [academicNodes],
  );

  const filterKey = `${search}|${levelId}|${subjectId}|${status}|${type}|${difficulty}|${chapterId}|${examCategoryId}`;

  const counts = useMemo(
    () => ({
      total: questions.length,
      published: questions.filter((item) => item.status === "published").length,
      review: questions.filter((item) => item.status === "review").length,
      draft: questions.filter((item) => item.status === "draft").length,
      archived: questions.filter((item) => item.status === "archived").length,
    }),
    [questions],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return questions
      .filter((question) => {
        if (levelId !== "all" && question.levelId !== levelId) return false;
        if (subjectId !== "all" && question.subjectId !== subjectId) return false;
        if (status !== "all" && question.status !== status) return false;
        if (type !== "all" && question.type !== type) return false;
        if (difficulty !== "all" && question.difficulty !== difficulty) return false;
        if (chapterId !== "all" && question.chapterId !== chapterId) return false;
        if (examCategoryId !== "all" && question.examCategoryId !== examCategoryId) {
          return false;
        }
        if (
          query &&
          !searchText(
            question.code,
            question.prompt.en,
            question.prompt.bn,
            question.tags.join(" "),
          ).includes(query)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [
    chapterId,
    difficulty,
    examCategoryId,
    levelId,
    questions,
    search,
    status,
    subjectId,
    type,
  ]);

  const pagination = usePagination(filtered, PAGE_SIZE, filterKey);

  const visibleSelectedIds = useMemo(
    () =>
      new Set(
        filtered
          .filter((question) => selectedIds.has(question.id))
          .map((question) => question.id),
      ),
    [filtered, selectedIds],
  );

  const selectedCount = visibleSelectedIds.size;

  const activeFilterCount = [
    search.trim(),
    levelId !== "all" ? levelId : "",
    subjectId !== "all" ? subjectId : "",
    status !== "all" ? status : "",
    type !== "all" ? type : "",
    difficulty !== "all" ? difficulty : "",
    chapterId !== "all" ? chapterId : "",
    examCategoryId !== "all" ? examCategoryId : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setLevelId("all");
    setSubjectId("all");
    setStatus("all");
    setType("all");
    setDifficulty("all");
    setChapterId("all");
    setExamCategoryId("all");
  };

  const importResult = useMemo(
    () =>
      parseQuestionsImport(importText, {
        nodes: academicNodes,
        author: CURRENT_ADMIN.name,
        existingCount: questions.length,
      }),
    [academicNodes, importText, questions.length],
  );

  const loadTemplate = () => {
    const subject =
      academicNodes.find((node) => node.id === "sub-physics") ??
      academicNodes.find((node) => SUBJECT_KINDS.has(node.kind));
    const levelId = subject?.parentId ?? levels[0]?.id ?? "lvl-secondary";
    const template = [
      {
        type: "single",
        prompt: {
          en: "Which quantity is measured in newtons?",
          bn: "কোন রাশিটি নিউটনে পরিমাপ করা হয়?",
        },
        options: [
          { text: { en: "Force", bn: "বল" }, correct: true },
          { text: { en: "Mass", bn: "ভর" }, correct: false },
          { text: { en: "Velocity", bn: "বেগ" }, correct: false },
          { text: { en: "Energy", bn: "শক্তি" }, correct: false },
        ],
        explanation: {
          en: "Force is measured in newtons (N).",
          bn: "বল নিউটন (N) এককে পরিমাপ করা হয়।",
        },
        difficulty: "easy",
        marks: 1,
        tags: ["force", "units"],
        levelId,
        subjectId: subject?.id ?? "sub-physics",
      },
      {
        type: "multiple",
        prompt: {
          en: "Which of the following are scalar quantities?",
          bn: "নিচের কোনগুলো স্কেলার রাশি?",
        },
        options: [
          { text: { en: "Speed", bn: "দ্রুতি" }, correct: true },
          { text: { en: "Velocity", bn: "বেগ" }, correct: false },
          { text: { en: "Mass", bn: "ভর" }, correct: true },
          { text: { en: "Displacement", bn: "সরণ" }, correct: false },
        ],
        explanation: {
          en: "Speed and mass have magnitude only.",
          bn: "দ্রুতি ও ভরের শুধু মান আছে।",
        },
        difficulty: "medium",
        marks: 2,
        tags: ["scalars"],
        levelId,
        subjectId: subject?.id ?? "sub-physics",
      },
    ];
    setImportText(JSON.stringify(template, null, 2));
    setImportFileName("");
    setImportOpen(true);
  };

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const handleExport = () => {
    downloadCsv(
      "shunno-questions.csv",
      filtered.map((question) => ({
        code: question.code,
        type: question.type,
        prompt_en: question.prompt.en,
        prompt_bn: question.prompt.bn,
        level: localized(
          academicNodes.find((node) => node.id === question.levelId)?.name,
          locale,
        ),
        subject: localized(
          academicNodes.find((node) => node.id === question.subjectId)?.name,
          locale,
        ),
        difficulty: question.difficulty,
        marks: question.marks,
        status: question.status,
        updated_at: question.updatedAt,
      })),
    );
    toast.success(tCommon("exportSuccess"), {
      description: tCommon("exportSuccessHint"),
    });
  };

  const handleImport = () => {
    if (importResult.error || importResult.questions.length === 0) {
      return;
    }
    addQuestions(importResult.questions);
    toast.success(t("importSuccess", { count: importResult.questions.length }), {
      description: t("importSuccessHint"),
    });
    setImportOpen(false);
    setImportText("");
    setImportFileName("");
    setSearch("");
    setStatus("all");
    pagination.setPage(1);
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    try {
      const text = await file.text();
      setImportText(text);
      setImportFileName(file.name);
    } catch {
      toast.error(t("importParseError"));
    }
  };

  const columns: DataTableColumn<Question>[] = [
    {
      id: "question",
      header: t("tableQuestion"),
      sortable: true,
      sortValue: (row) => row.code,
      className: "max-w-[380px] min-w-[260px]",
      cell: (row) => (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {row.code}
            </span>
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
            {localized(row.prompt, locale)}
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
      cell: (row) => {
        const subject = academicNodes.find((node) => node.id === row.subjectId);
        const level = academicNodes.find((node) => node.id === row.levelId);
        const classNode = row.classId
          ? academicNodes.find((node) => node.id === row.classId)
          : undefined;
        const category = row.examCategoryId
          ? academicNodes.find((node) => node.id === row.examCategoryId)
          : undefined;
        return (
          <div className="space-y-0.5">
            <p className="text-xs font-medium">
              {subject ? localized(subject.name, locale) : "—"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {[level, classNode, category]
                .filter(Boolean)
                .map((node) => localized(node?.name, locale))
                .join(" · ") || "—"}
            </p>
          </div>
        );
      },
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
      cell: (row) => <span className="text-xs tabular-nums">{row.marks}</span>,
    },
    {
      id: "status",
      header: t("tableStatus"),
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => <StatusBadge status={row.status} group="questionStatus" />,
    },
    {
      id: "updated",
      header: t("tableUpdated"),
      sortable: true,
      sortValue: (row) => row.updatedAt,
      cell: (row) => (
        <span className="text-xs whitespace-nowrap text-muted-foreground">
          {formatDate(row.updatedAt, locale)}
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
            {
              label: t("duplicate"),
              icon: CopyIcon,
              onSelect: () => {
                duplicateQuestion(row.id);
                toast.success(t("duplicateSuccess"), {
                  description: t("duplicateSuccessHint"),
                });
              },
            },
            ...(row.status !== "published"
              ? [
                  {
                    label: t("publish"),
                    icon: CircleCheckIcon,
                    onSelect: () => {
                      setQuestionStatus([row.id], "published");
                      toast.success(t("publishSuccess"));
                    },
                  },
                ]
              : []),
            ...(row.status === "published" || row.status === "review"
              ? [
                  {
                    label: t("unpublish"),
                    icon: FileTextIcon,
                    onSelect: () => {
                      setQuestionStatus([row.id], "draft");
                      toast.success(t("unpublishSuccess"));
                    },
                  },
                ]
              : []),
            ...(row.status !== "archived"
              ? [
                  {
                    label: t("archive"),
                    icon: ArchiveIcon,
                    onSelect: () => {
                      setQuestionStatus([row.id], "archived");
                      toast.success(t("archiveSuccess"));
                    },
                  },
                ]
              : []),
            {
              label: t("delete"),
              icon: Trash2Icon,
              variant: "destructive",
              separatorBefore: true,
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
            <Button variant="outline" size="sm" className="h-9 gap-1.5" onClick={handleExport}>
              <DownloadIcon aria-hidden="true" />
              {t("export")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => setImportOpen(true)}
            >
              <UploadIcon aria-hidden="true" />
              {t("import")}
            </Button>
            <Link
              href="/admin/questions/new"
              className={buttonVariants({ size: "sm", className: "h-9 gap-1.5" })}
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
            ["total", counts.total],
            ["published", counts.published],
            ["review", counts.review],
            ["drafts", counts.draft],
            ["archived", counts.archived],
          ] as const
        ).map(([key, value]) => (
          <div
            key={key}
            className="rounded-xl border border-border/70 bg-card px-4 py-3 shadow-sm"
          >
            <p className="text-[11px] font-medium text-muted-foreground">{t(key)}</p>
            <p className="mt-0.5 text-xl font-semibold tracking-tight tabular-nums">
              {value}
            </p>
          </div>
        ))}
      </div>

      <FilterBar
        actions={
          activeFilterCount > 0 ? (
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={clearFilters}>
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
          className="sm:w-64"
        />
        <FilterSelect
          value={levelId}
          onChange={(value) => {
            setLevelId(value);
            setSubjectId("all");
            setChapterId("all");
          }}
          options={[
            { value: "all", label: tCommon("allLevels") },
            ...levels.map((node) => ({
              value: node.id,
              label: localized(node.name, locale),
            })),
          ]}
          ariaLabel={t("filterLevel")}
          className="w-full sm:w-40"
        />
        <FilterSelect
          value={subjectId}
          onChange={(value) => {
            setSubjectId(value);
            setChapterId("all");
          }}
          options={[
            { value: "all", label: tCommon("allSubjects") },
            ...subjects.map((node) => ({
              value: node.id,
              label: localized(node.name, locale),
            })),
          ]}
          ariaLabel={t("filterSubject")}
          className="w-full sm:w-44"
        />
        <FilterSelect
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: tCommon("allStatuses") },
            { value: "published", label: tEnums("questionStatus.published") },
            { value: "review", label: tEnums("questionStatus.review") },
            { value: "draft", label: tEnums("questionStatus.draft") },
            { value: "archived", label: tEnums("questionStatus.archived") },
          ]}
          ariaLabel={t("filterStatus")}
          className="w-full sm:w-36"
        />
        <FilterSelect
          value={type}
          onChange={setType}
          options={[
            { value: "all", label: tCommon("allTypes") },
            { value: "single", label: tEnums("questionType.single") },
            { value: "multiple", label: tEnums("questionType.multiple") },
            { value: "true-false", label: tEnums("questionType.true-false") },
          ]}
          ariaLabel={t("filterType")}
          className="w-full sm:w-40"
        />
        <FilterSelect
          value={difficulty}
          onChange={setDifficulty}
          options={[
            { value: "all", label: tCommon("allDifficulties") },
            { value: "easy", label: tEnums("difficulty.easy") },
            { value: "medium", label: tEnums("difficulty.medium") },
            { value: "hard", label: tEnums("difficulty.hard") },
          ]}
          ariaLabel={t("filterDifficulty")}
          className="w-full sm:w-36"
        />
        <FilterSelect
          value={chapterId}
          onChange={setChapterId}
          options={[
            { value: "all", label: tCommon("all") },
            ...chapters.map((node) => ({
              value: node.id,
              label: localized(node.name, locale),
            })),
          ]}
          ariaLabel={t("filterChapter")}
          className="w-full sm:w-40"
        />
        <FilterSelect
          value={examCategoryId}
          onChange={setExamCategoryId}
          options={[
            { value: "all", label: tCommon("allCategories") },
            ...examCategories.map((node) => ({
              value: node.id,
              label: localized(node.name, locale),
            })),
          ]}
          ariaLabel={t("filterExamCategory")}
          className="w-full sm:w-44"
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
            onClick={() => {
              const ids = [...visibleSelectedIds];
              setQuestionStatus(ids, "published");
              setSelectedIds(new Set());
              toast.success(t("bulkPublishSuccess", { count: ids.length }));
            }}
          >
            <CircleCheckIcon aria-hidden="true" />
            {t("bulkPublish")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5"
            onClick={() => {
              const ids = [...visibleSelectedIds];
              setQuestionStatus(ids, "archived");
              setSelectedIds(new Set());
              toast.success(t("bulkArchiveSuccess", { count: ids.length }));
            }}
          >
            <ArchiveIcon aria-hidden="true" />
            {t("bulkArchive")}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="h-8 gap-1.5"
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
          rows={pagination.pageItems}
          getRowId={(row) => row.id}
          selectable
          selectedIds={visibleSelectedIds}
          onSelectionChange={setSelectedIds}
          caption={t("title")}
          emptyTitle={activeFilterCount > 0 ? t("noQuestionsFiltered") : t("noQuestions")}
          emptyDescription={
            activeFilterCount > 0 ? t("noQuestionsFilteredHint") : t("noQuestionsHint")
          }
          emptyAction={
            activeFilterCount > 0 ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                {t("clearFilters")}
              </Button>
            ) : (
              <Link
                href="/admin/questions/new"
                className={buttonVariants({ size: "sm", className: "gap-1.5" })}
              >
                <PlusIcon aria-hidden="true" />
                {t("new")}
              </Link>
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
          deleteQuestion(deleteTarget.id);
          setSelectedIds((current) => {
            const next = new Set(current);
            next.delete(deleteTarget.id);
            return next;
          });
          setDeleteTarget(null);
          toast.success(t("deleteSuccess"));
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
          const ids = [...visibleSelectedIds];
          ids.forEach((id) => deleteQuestion(id));
          setSelectedIds(new Set());
          toast.success(t("bulkDeleteSuccess", { count: ids.length }));
        }}
      />

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("importTitle")}</DialogTitle>
            <DialogDescription>{t("importDesc")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              <p className="font-medium text-foreground">{t("importFormat")}</p>
              <pre className="mt-1 overflow-x-auto font-mono text-[10px] whitespace-pre-wrap">{`[
  {
    "type": "single" | "multiple" | "true-false",
    "prompt": { "en": "…", "bn": "…" },
    "options": [{ "text": { "en": "…", "bn": "…" }, "correct": true }],
    "difficulty": "easy" | "medium" | "hard",
    "marks": 1, "tags": ["…"], "levelId": "…", "subjectId": "…"
  }
]`}</pre>
              <p className="mt-1.5">{t("importHelp")}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "h-8 cursor-pointer gap-1.5",
                )}
              >
                <UploadIcon aria-hidden="true" />
                {t("importFile")}
                <input
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={(event) => {
                    void handleFileChange(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
              <Button variant="ghost" size="sm" className="h-8" onClick={loadTemplate}>
                {t("importTemplate")}
              </Button>
              {importFileName ? (
                <span className="truncate text-[11px] text-muted-foreground">
                  {importFileName}
                </span>
              ) : null}
            </div>

            <Field label={t("importPlaceholder")} htmlFor="question-import-json">
              <Textarea
                id="question-import-json"
                value={importText}
                onChange={(event) => setImportText(event.target.value)}
                placeholder={t("importPlaceholder")}
                rows={9}
                spellCheck={false}
                className="font-mono text-xs"
              />
            </Field>

            {importResult.error ? (
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                {importResult.error === "parse"
                  ? t("importParseError")
                  : t("importInvalid")}
              </p>
            ) : importResult.questions.length > 0 ? (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {t("importCount", { count: importResult.questions.length })}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              {tActions("cancel")}
            </Button>
            <Button
              onClick={handleImport}
              disabled={Boolean(importResult.error) || importResult.questions.length === 0}
              className="gap-1.5"
            >
              <UploadIcon aria-hidden="true" />
              {t("importButton")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>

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
                  {previewQuestion.code} ·{" "}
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
                    {tEditor("marksLabel")}: {previewQuestion.marks}
                  </span>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
                  <p className="text-sm leading-relaxed font-medium">
                    {localized(previewQuestion.prompt, locale)}
                  </p>
                </div>

                <ul className="space-y-2">
                  {previewQuestion.options.map((option, index) => (
                    <li
                      key={option.id}
                      className={cn(
                        "flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm",
                        option.correct
                          ? "border-emerald-500/40 bg-emerald-500/[0.07]"
                          : "border-border/70",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                          option.correct
                            ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "text-muted-foreground",
                        )}
                      >
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span className="min-w-0 flex-1 leading-relaxed">
                        {localized(option.text, locale)}
                      </span>
                      {option.correct ? (
                        <span className="shrink-0 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                          {t("correctOption")}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>

                {localized(previewQuestion.explanation, locale) ? (
                  <div className="space-y-1 rounded-xl border border-border/70 p-3">
                    <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      {tEditor("explanationTitle")}
                    </p>
                    <p className="text-xs leading-relaxed">
                      {localized(previewQuestion.explanation, locale)}
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                  <span>
                    {tEditor("levelLabel")}:{" "}
                    {localized(
                      academicNodes.find((node) => node.id === previewQuestion.levelId)?.name,
                      locale,
                    )}
                  </span>
                  <span>·</span>
                  <span>
                    {tEditor("subjectLabel")}:{" "}
                    {localized(
                      academicNodes.find((node) => node.id === previewQuestion.subjectId)?.name,
                      locale,
                    )}
                  </span>
                  {previewQuestion.tags.length > 0 ? (
                    <>
                      <span>·</span>
                      <span>{previewQuestion.tags.map((tag) => `#${tag}`).join(" ")}</span>
                    </>
                  ) : null}
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setPreviewQuestion(null)}>
                  {tActions("close")}
                </Button>
                <Link
                  href={`/admin/questions/${previewQuestion.id}`}
                  className={buttonVariants({ size: "sm", className: "h-8 gap-1.5" })}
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
