"use client";

import { Suspense, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArchiveIcon,
  CheckCircle2Icon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  FileTextIcon,
  LibraryBigIcon,
  LinkIcon,
  PencilIcon,
  PlusIcon,
  PresentationIcon,
  StickyNoteIcon,
  Trash2Icon,
  UploadIcon,
  VideoIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ActionMenu } from "@/components/admin/ui/action-menu";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { InfoRow } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Pagination } from "@/components/admin/ui/pagination";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { PageSkeleton } from "@/components/admin/ui/states";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { MaterialFormDialog } from "@/components/admin/materials/material-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { usePagination } from "@/hooks/use-pagination";
import {
  downloadCsv,
  formatDate,
  formatDateTime,
  formatFileSize,
  formatNumber,
  localized,
} from "@/lib/admin/format";
import { getNodePath, nodeName, searchText } from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import type { Material, MaterialType, MaterialStatus } from "@/lib/admin/types";

const PAGE_SIZE = 10;
const STORAGE_LIMIT_MB = 4096;
const SUBJECT_KINDS = new Set(["subject", "bcs", "department", "admission", "job"]);

const TYPE_ICONS: Record<MaterialType, typeof FileTextIcon> = {
  pdf: FileTextIcon,
  note: StickyNoteIcon,
  slides: PresentationIcon,
  video: VideoIcon,
  link: LinkIcon,
};

const MATERIAL_TYPES: MaterialType[] = ["pdf", "note", "slides", "video", "link"];

export default function MaterialsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MaterialsContent />
    </Suspense>
  );
}

function MaterialsContent() {
  const t = useTranslations("Admin.materials");
  const tCommon = useTranslations("Admin.common");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    hydrated,
    materials,
    academicNodes,
    setMaterialStatus,
    deleteMaterial,
  } = useAdminStore();

  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [levelId, setLevelId] = useState("all");
  const [subjectId, setSubjectId] = useState("all");
  const [formOpen, setFormOpen] = useState(
    () => searchParams.get("create") === "1",
  );
  const [editing, setEditing] = useState<Material | undefined>(undefined);
  const [previewId, setPreviewId] = useState<string | null>(() =>
    searchParams.get("preview"),
  );
  const [deleteTarget, setDeleteTarget] = useState<Material | null>(null);

  const syncQuery = (updates: { create?: string | null; preview?: string | null }) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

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
            getNodePath(academicNodes, node.id).some(
              (item) => item.id === levelId,
            )),
      ),
    [academicNodes, levelId],
  );

  const stats = useMemo(() => {
    const published = materials.filter(
      (material) => material.status === "published",
    ).length;
    const drafts = materials.filter(
      (material) =>
        material.status === "draft" || material.status === "review",
    ).length;
    const downloads = materials.reduce(
      (sum, material) => sum + material.downloads,
      0,
    );
    const totalSize = materials.reduce(
      (sum, material) => sum + material.fileSizeMb,
      0,
    );
    const byType = MATERIAL_TYPES.map((value) => ({
      value,
      count: materials.filter((material) => material.type === value).length,
    }));
    return { published, drafts, downloads, totalSize, byType };
  }, [materials]);

  const filterKey = `${search}|${type}|${status}|${levelId}|${subjectId}`;

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return materials
      .filter((material) => {
        if (type !== "all" && material.type !== type) return false;
        if (status !== "all" && material.status !== status) return false;
        if (levelId !== "all" && material.levelId !== levelId) return false;
        if (subjectId !== "all" && material.subjectId !== subjectId) {
          return false;
        }
        if (query) {
          const haystack = searchText(
            material.id,
            material.title.en,
            material.title.bn,
            material.fileName,
            material.author,
            ...material.tags,
          );
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [levelId, materials, search, status, subjectId, type]);

  const pagination = usePagination(filtered, PAGE_SIZE, filterKey);

  const activeFilterCount = [
    search.trim(),
    type !== "all" ? type : "",
    status !== "all" ? status : "",
    levelId !== "all" ? levelId : "",
    subjectId !== "all" ? subjectId : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setType("all");
    setStatus("all");
    setLevelId("all");
    setSubjectId("all");
  };

  const previewMaterial = previewId
    ? materials.find((material) => material.id === previewId)
    : undefined;

  const openCreate = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const openEdit = (material: Material) => {
    setEditing(material);
    setFormOpen(true);
  };

  const openPreview = (material: Material) => {
    setPreviewId(material.id);
    syncQuery({ preview: material.id });
  };

  const closePreview = () => {
    setPreviewId(null);
    if (searchParams.get("preview")) {
      syncQuery({ preview: null });
    }
  };

  const closeForm = (open: boolean) => {
    setFormOpen(open);
    if (!open) {
      setEditing(undefined);
      if (searchParams.get("create")) {
        syncQuery({ create: null });
      }
    }
  };

  const changeStatus = (material: Material, next: MaterialStatus) => {
    setMaterialStatus(material.id, next);
    toast.success(
      next === "published"
        ? t("statusPublishSuccess")
        : next === "draft"
          ? t("statusUnpublishSuccess")
          : next === "archived"
            ? t("statusArchiveSuccess")
            : t("statusChangeSuccess"),
    );
  };

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const handleExport = () => {
    downloadCsv(
      "shunno-materials.csv",
      filtered.map((material) => ({
        id: material.id,
        title_en: material.title.en,
        title_bn: material.title.bn,
        type: material.type,
        status: material.status,
        level: nodeName(academicNodes, material.levelId, "en"),
        subject: nodeName(academicNodes, material.subjectId, "en"),
        chapter: nodeName(academicNodes, material.chapterId, "en"),
        file_name: material.fileName,
        file_size_mb: material.fileSizeMb,
        pages: material.pages ?? "",
        downloads: material.downloads,
        views: material.views,
        tags: material.tags.join("; "),
        updated_at: material.updatedAt,
      })),
    );
    toast.success(tCommon("exportSuccess"), {
      description: tCommon("exportSuccessHint"),
    });
  };

  const columns: DataTableColumn<Material>[] = [
    {
      id: "material",
      header: t("tableMaterial"),
      sortable: true,
      sortValue: (row) => row.title.en,
      className: "min-w-[240px] max-w-[340px]",
      cell: (row) => {
        const Icon = TYPE_ICONS[row.type];
        return (
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            >
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <button
                type="button"
                onClick={() => openPreview(row)}
                className="line-clamp-2 cursor-pointer text-left text-sm font-medium outline-none hover:text-primary focus-visible:underline"
              >
                {localized(row.title, locale)}
              </button>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="max-w-[180px] truncate font-mono text-[10px]">
                  {row.fileName}
                </span>
                {row.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-muted px-1.5 py-0.5 text-[10px]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      id: "type",
      header: t("tableType"),
      sortable: true,
      sortValue: (row) => row.type,
      cell: (row) => (
        <Badge variant="outline">{tEnums(`materialType.${row.type}`)}</Badge>
      ),
    },
    {
      id: "organization",
      header: t("tableOrganization"),
      sortable: true,
      sortValue: (row) =>
        `${nodeName(academicNodes, row.levelId, "en")} ${nodeName(academicNodes, row.subjectId, "en")}`,
      className: "min-w-[150px]",
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium">
            {nodeName(academicNodes, row.subjectId, locale)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {nodeName(academicNodes, row.levelId, locale)}
            {row.chapterId
              ? ` · ${nodeName(academicNodes, row.chapterId, locale)}`
              : ""}
          </p>
        </div>
      ),
    },
    {
      id: "size",
      header: t("tableSize"),
      sortable: true,
      sortValue: (row) => row.fileSizeMb,
      align: "right",
      cell: (row) => (
        <span className="text-xs whitespace-nowrap tabular-nums">
          {formatFileSize(row.fileSizeMb, locale)}
        </span>
      ),
    },
    {
      id: "downloads",
      header: t("tableDownloads"),
      sortable: true,
      sortValue: (row) => row.downloads,
      align: "right",
      cell: (row) => (
        <span className="text-xs font-medium tabular-nums">
          {formatNumber(row.downloads, locale)}
        </span>
      ),
    },
    {
      id: "status",
      header: t("tableStatus"),
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => (
        <StatusBadge status={row.status} group="materialStatus" />
      ),
    },
    {
      id: "updated",
      header: t("tableUpdated"),
      sortable: true,
      sortValue: (row) => new Date(row.updatedAt).getTime(),
      className: "min-w-[110px]",
      cell: (row) => (
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">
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
          label={tCommon("moreActions")}
          items={[
            {
              label: t("preview"),
              icon: EyeIcon,
              onSelect: () => openPreview(row),
            },
            {
              label: t("edit"),
              icon: PencilIcon,
              onSelect: () => openEdit(row),
            },
            ...(row.status !== "published"
              ? [
                  {
                    label: t("publish"),
                    icon: CheckCircle2Icon,
                    onSelect: () => changeStatus(row, "published"),
                  },
                ]
              : []),
            ...(row.status === "published" || row.status === "review"
              ? [
                  {
                    label: t("unpublish"),
                    icon: EyeOffIcon,
                    onSelect: () => changeStatus(row, "draft"),
                  },
                ]
              : []),
            ...(row.status !== "archived"
              ? [
                  {
                    label: t("archive"),
                    icon: ArchiveIcon,
                    onSelect: () => changeStatus(row, "archived"),
                  },
                ]
              : []),
            {
              label: t("delete"),
              icon: Trash2Icon,
              variant: "destructive" as const,
              separatorBefore: true,
              onSelect: () => setDeleteTarget(row),
            },
          ]}
        />
      ),
    },
  ];

  const storagePercent = Math.min(
    100,
    (stats.totalSize / STORAGE_LIMIT_MB) * 100,
  );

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
              onClick={handleExport}
            >
              <DownloadIcon aria-hidden="true" />
              {t("export")}
            </Button>
            <Button size="sm" className="h-9 gap-1.5" onClick={openCreate}>
              <UploadIcon aria-hidden="true" />
              {t("upload")}
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("totalMaterials")}
          value={formatNumber(materials.length, locale)}
          hint={t("tableType")}
          icon={LibraryBigIcon}
          accent="primary"
        />
        <StatCard
          label={t("published")}
          value={formatNumber(stats.published, locale)}
          hint={t("tableStatus")}
          icon={CheckCircle2Icon}
          accent="emerald"
        />
        <StatCard
          label={t("drafts")}
          value={formatNumber(stats.drafts, locale)}
          hint={t("draftHint")}
          icon={StickyNoteIcon}
          accent="amber"
        />
        <StatCard
          label={t("downloads")}
          value={formatNumber(stats.downloads, locale)}
          hint={t("downloadCount", {
            count: formatNumber(stats.downloads, locale),
          })}
          icon={DownloadIcon}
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
          className="sm:w-60"
        />
        <FilterSelect
          value={type}
          onChange={setType}
          options={[
            { value: "all", label: tCommon("allTypes") },
            ...MATERIAL_TYPES.map((value) => ({
              value,
              label: tEnums(`materialType.${value}`),
            })),
          ]}
          ariaLabel={t("filterType")}
          className="w-full sm:w-32"
        />
        <FilterSelect
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: tCommon("allStatuses") },
            { value: "published", label: tEnums("materialStatus.published") },
            { value: "draft", label: tEnums("materialStatus.draft") },
            { value: "review", label: tEnums("materialStatus.review") },
            { value: "archived", label: tEnums("materialStatus.archived") },
          ]}
          ariaLabel={t("filterStatus")}
          className="w-full sm:w-36"
        />
        <FilterSelect
          value={levelId}
          onChange={(value) => {
            setLevelId(value);
            setSubjectId("all");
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
          onChange={setSubjectId}
          options={[
            { value: "all", label: tCommon("allSubjects") },
            ...subjects.map((node) => ({
              value: node.id,
              label: localized(node.name, locale),
            })),
          ]}
          ariaLabel={t("filterSubject")}
          className="w-full sm:w-40"
        />
      </FilterBar>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Panel flush>
          <DataTable
            columns={columns}
            rows={pagination.pageItems}
            getRowId={(row) => row.id}
            caption={t("title")}
            emptyTitle={
              activeFilterCount > 0 ? t("noMaterialsFiltered") : t("noMaterials")
            }
            emptyDescription={
              activeFilterCount > 0
                ? t("noMaterialsFilteredHint")
                : t("noMaterialsHint")
            }
            emptyAction={
              activeFilterCount > 0 ? (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  {tCommon("clearSelection")}
                </Button>
              ) : (
                <Button size="sm" className="gap-1.5" onClick={openCreate}>
                  <PlusIcon aria-hidden="true" />
                  {t("upload")}
                </Button>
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

        <div className="space-y-4">
          <Panel title={t("storageUsed")} description={t("storageHint")}>
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-semibold tracking-tight tabular-nums">
                  {formatFileSize(stats.totalSize, locale)}
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {Math.round(storagePercent)}%
                </span>
              </div>
              <Progress
                value={storagePercent}
                aria-label={t("storageUsed")}
              />
            </div>
          </Panel>

          <Panel title={t("tableType")}>
            <ul className="space-y-2.5">
              {stats.byType.map((item) => {
                const Icon = TYPE_ICONS[item.value];
                return (
                  <li
                    key={item.value}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <Icon aria-hidden="true" className="size-3.5" />
                      {tEnums(`materialType.${item.value}`)}
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatNumber(item.count, locale)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <p className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">
              {t("localOnly")}:
            </span>{" "}
            {t("localOnlyHint")}
          </p>
        </div>
      </div>

      <MaterialFormDialog
        open={formOpen}
        onOpenChange={closeForm}
        material={editing}
      />

      <Dialog
        open={Boolean(previewMaterial)}
        onOpenChange={(open) => {
          if (!open) closePreview();
        }}
      >
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("previewTitle")}</DialogTitle>
            <DialogDescription>{t("previewDesc")}</DialogDescription>
          </DialogHeader>

          {previewMaterial ? (
            <div className="space-y-4">
              <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    status={previewMaterial.status}
                    group="materialStatus"
                  />
                  <Badge variant="info">
                    {tEnums(`materialType.${previewMaterial.type}`)}
                  </Badge>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {previewMaterial.id}
                  </span>
                </div>
                <h3 className="text-base font-semibold">
                  {localized(previewMaterial.title, locale)}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {localized(previewMaterial.description, locale) ||
                    tCommon("noData")}
                </p>
                {previewMaterial.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {previewMaterial.tags.map((tag) => (
                      <Badge key={tag} variant="muted">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-border/70 px-3.5 py-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileTextIcon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">
                    {previewMaterial.fileName}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatFileSize(previewMaterial.fileSizeMb, locale)}
                    {previewMaterial.pages
                      ? ` · ${t("pagesCount", {
                          count: formatNumber(previewMaterial.pages, locale),
                        })}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border/70 px-3.5 py-1">
                <dl className="divide-y divide-border/50">
                  <InfoRow label={t("level")}>
                    {nodeName(academicNodes, previewMaterial.levelId, locale)}
                  </InfoRow>
                  <InfoRow label={t("subject")}>
                    {nodeName(academicNodes, previewMaterial.subjectId, locale)}
                  </InfoRow>
                  <InfoRow label={t("chapter")}>
                    {nodeName(academicNodes, previewMaterial.chapterId, locale)}
                  </InfoRow>
                  <InfoRow label={t("format")}>
                    {tEnums(`materialType.${previewMaterial.type}`)}
                  </InfoRow>
                  <InfoRow label={t("fileSize")}>
                    {formatFileSize(previewMaterial.fileSizeMb, locale)}
                  </InfoRow>
                  <InfoRow label={t("downloads")}>
                    {formatNumber(previewMaterial.downloads, locale)}
                  </InfoRow>
                  <InfoRow label={t("author")}>
                    {previewMaterial.author}
                  </InfoRow>
                  <InfoRow label={t("created")}>
                    {formatDate(previewMaterial.createdAt, locale)}
                  </InfoRow>
                  <InfoRow label={t("updated")}>
                    {formatDateTime(previewMaterial.updatedAt, locale)}
                  </InfoRow>
                  {previewMaterial.publishedAt ? (
                    <InfoRow label={t("publishedAt")}>
                      {formatDateTime(previewMaterial.publishedAt, locale)}
                    </InfoRow>
                  ) : null}
                </dl>
              </div>

              <p className="rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                {t("localOnlyHint")}
              </p>
            </div>
          ) : null}

          <DialogFooter>
            {previewMaterial ? (
              <>
                <Button
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => {
                    const target = previewMaterial;
                    closePreview();
                    openEdit(target);
                  }}
                >
                  <PencilIcon aria-hidden="true" />
                  {t("edit")}
                </Button>
                <Button
                  className="gap-1.5"
                  onClick={() =>
                    toast.info(t("localOnly"), {
                      description: t("localOnlyHint"),
                    })
                  }
                >
                  <ExternalLinkIcon aria-hidden="true" />
                  {t("openResource")}
                </Button>
              </>
            ) : null}
            <Button variant="outline" onClick={closePreview}>
              {t("close")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>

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
          deleteMaterial(deleteTarget.id);
          if (previewId === deleteTarget.id) closePreview();
          setDeleteTarget(null);
          toast.success(t("deleteSuccess"));
        }}
      />
    </div>
  );
}
