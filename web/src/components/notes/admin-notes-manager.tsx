"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  FileTextIcon,
  HardDriveIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  StickyNoteIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  formatBytes,
  formatNoteDate,
  getNoteTitle,
  type NoteItem,
  type NotesListResponse,
  type NoteStatus,
  type NoteSummary,
} from "./notes-types";

const MAX_PDF_BYTES = 20 * 1024 * 1024;
const PAGE_LIMIT = 15;

type AcademicItem = {
  id: string;
  name: string;
  classId?: string;
  subjectId?: string;
};

type AdminAcademicsPayload = {
  data?: {
    classes?: AcademicItem[];
    subjects?: AcademicItem[];
    chapters?: AcademicItem[];
  };
};

export function AdminNotesManager() {
  const t = useTranslations("Notes");
  const tAdmin = useTranslations("Notes.admin");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlQuery = searchParams.get("q") ?? "";
  const urlStatus = searchParams.get("status") ?? "all";
  const urlClassId = searchParams.get("classId") ?? "";
  const urlSubjectId = searchParams.get("subjectId") ?? "";
  const urlPage = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [summary, setSummary] = useState<NoteSummary>({
    total: 0,
    published: 0,
    drafts: 0,
    downloads: 0,
    totalSizeBytes: 0,
  });
  const [meta, setMeta] = useState({
    page: 1,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [classes, setClasses] = useState<AcademicItem[]>([]);
  const [subjects, setSubjects] = useState<AcademicItem[]>([]);
  const [chapters, setChapters] = useState<AcademicItem[]>([]);

  const [formOpen, setFormOpen] = useState(
    () => searchParams.get("create") === "1",
  );
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [previewNote, setPreviewNote] = useState<NoteItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NoteItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [titleEn, setTitleEn] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [description, setDescription] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [status, setStatus] = useState<NoteStatus>("published");
  const [tagsInput, setTagsInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === "all") {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const queryString = next.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  // Debounce search query into URL params
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlQuery) return;
    const timer = setTimeout(() => {
      updateParams({ q: trimmed || null, page: null });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, updateParams, urlQuery]);

  // Load academics dropdowns from MongoDB
  useEffect(() => {
    let cancelled = false;
    fetch("/api/backend/admin/academics", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: AdminAcademicsPayload | null) => {
        if (cancelled || !payload?.data) return;
        setClasses(payload.data.classes ?? []);
        setSubjects(payload.data.subjects ?? []);
        setChapters(payload.data.chapters ?? []);
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const requestKey = `${urlPage}|${urlQuery}|${urlStatus}|${urlClassId}|${urlSubjectId}|${reloadKey}`;
  const loading = loadedKey !== requestKey;

  // Load notes list from Express via admin BFF
  useEffect(() => {
    let cancelled = false;

    const params = new URLSearchParams();
    params.set("page", String(urlPage));
    params.set("limit", String(PAGE_LIMIT));
    if (urlQuery) params.set("q", urlQuery);
    if (urlStatus && urlStatus !== "all") params.set("status", urlStatus);
    if (urlClassId) params.set("classId", urlClassId);
    if (urlSubjectId) params.set("subjectId", urlSubjectId);

    fetch(`/api/admin/notes?${params.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(payload?.error?.message || t("loadError"));
        }
        return (await res.json()) as NotesListResponse;
      })
      .then((payload) => {
        if (cancelled) return;
        setError(null);
        setNotes(payload.data);
        setMeta({
          page: payload.meta.page,
          total: payload.meta.total,
          totalPages: payload.meta.totalPages,
          hasNextPage: payload.meta.hasNextPage,
          hasPreviousPage: payload.meta.hasPreviousPage,
        });
        if (payload.meta.summary) {
          setSummary(payload.meta.summary);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : t("loadError"));
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, t, urlClassId, urlPage, urlQuery, urlStatus, urlSubjectId]);

  const filterSubjects = useMemo(() => {
    if (!urlClassId) return subjects;
    return subjects.filter((item) => item.classId === urlClassId);
  }, [subjects, urlClassId]);

  const formSubjects = useMemo(() => {
    if (!classId) return subjects;
    return subjects.filter((item) => item.classId === classId);
  }, [classId, subjects]);

  const formChapters = useMemo(() => {
    if (!subjectId) return [];
    return chapters.filter((item) => item.subjectId === subjectId);
  }, [chapters, subjectId]);

  const resetForm = () => {
    setTitleEn("");
    setTitleBn("");
    setDescription("");
    setClassId("");
    setSubjectId("");
    setChapterId("");
    setStatus("published");
    setTagsInput("");
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const openCreate = () => {
    setEditingNote(null);
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (note: NoteItem) => {
    setEditingNote(note);
    setTitleEn(note.title.en);
    setTitleBn(note.title.bn === note.title.en ? "" : note.title.bn);
    setDescription(note.description);
    setClassId(note.classId ?? "");
    setSubjectId(note.subjectId ?? "");
    setChapterId(note.chapterId ?? "");
    setStatus(note.status);
    setTagsInput(note.tags.join(", "));
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setFormOpen(true);
  };

  const closeForm = (open: boolean) => {
    setFormOpen(open);
    if (!open) {
      setEditingNote(null);
      resetForm();
      if (searchParams.get("create")) {
        updateParams({ create: null });
      }
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (
      file.type &&
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      toast.error(tAdmin("invalidFileType"));
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      toast.error(tAdmin("fileTooLarge"));
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (titleEn.trim().length < 2) {
      toast.error(tAdmin("titleRequired"));
      return;
    }
    if (!editingNote && !selectedFile) {
      toast.error(tAdmin("fileRequired"));
      return;
    }

    setSubmitting(true);
    try {
      if (!editingNote) {
        const formData = new FormData();
        formData.append("titleEn", titleEn.trim());
        if (titleBn.trim()) formData.append("titleBn", titleBn.trim());
        if (description.trim()) formData.append("description", description.trim());
        if (classId) formData.append("classId", classId);
        if (subjectId) formData.append("subjectId", subjectId);
        if (chapterId) formData.append("chapterId", chapterId);
        formData.append("status", status);
        if (tagsInput.trim()) formData.append("tags", tagsInput.trim());
        if (selectedFile) formData.append("file", selectedFile);

        const res = await fetch("/api/admin/notes", {
          method: "POST",
          body: formData,
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(payload?.error?.message || tAdmin("actionFailed"));
        }
        toast.success(tAdmin("uploadSuccess"));
      } else {
        const res = await fetch(`/api/admin/notes/${editingNote.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            titleEn: titleEn.trim(),
            titleBn: titleBn.trim() || titleEn.trim(),
            description: description.trim(),
            classId: classId || null,
            subjectId: subjectId || null,
            chapterId: chapterId || null,
            status,
            tags: tagsInput
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
          }),
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(payload?.error?.message || tAdmin("actionFailed"));
        }

        if (selectedFile) {
          const fileForm = new FormData();
          fileForm.append("file", selectedFile);
          const fileRes = await fetch(`/api/admin/notes/${editingNote.id}/file`, {
            method: "PUT",
            body: fileForm,
          });
          if (!fileRes.ok) {
            const payload = (await fileRes.json().catch(() => null)) as {
              error?: { message?: string };
            } | null;
            throw new Error(payload?.error?.message || tAdmin("actionFailed"));
          }
          toast.success(tAdmin("fileReplaceSuccess"));
        } else {
          toast.success(tAdmin("updateSuccess"));
        }
      }

      closeForm(false);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tAdmin("actionFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (note: NoteItem) => {
    const nextStatus: NoteStatus =
      note.status === "published" ? "draft" : "published";
    try {
      const res = await fetch(`/api/admin/notes/${note.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        throw new Error(tAdmin("actionFailed"));
      }
      toast.success(tAdmin("updateSuccess"));
      setReloadKey((k) => k + 1);
    } catch {
      toast.error(tAdmin("actionFailed"));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/notes/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(payload?.error?.message || tAdmin("actionFailed"));
      }
      toast.success(tAdmin("deleteSuccess"));
      setDeleteTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tAdmin("actionFailed"));
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(
    urlQuery ||
      (urlStatus && urlStatus !== "all") ||
      urlClassId ||
      urlSubjectId,
  );

  const clearFilters = () => {
    setSearchInput("");
    updateParams({
      q: null,
      status: null,
      classId: null,
      subjectId: null,
      page: null,
    });
  };

  return (
    <div className={cn("space-y-5", locale === "bn" && "font-bengali")}>
      <PageHeader
        eyebrow={tAdmin("eyebrow")}
        title={tAdmin("title")}
        description={tAdmin("description")}
        actions={
          <Button size="sm" className="h-9 gap-1.5" onClick={openCreate}>
            <UploadIcon aria-hidden="true" className="size-4" />
            {tAdmin("uploadNote")}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label={tAdmin("totalNotes")}
          value={String(summary.total)}
          icon={FileTextIcon}
          accent="primary"
        />
        <StatCard
          label={tAdmin("published")}
          value={String(summary.published)}
          icon={CheckCircle2Icon}
          accent="emerald"
        />
        <StatCard
          label={tAdmin("drafts")}
          value={String(summary.drafts)}
          icon={StickyNoteIcon}
          accent="amber"
        />
        <StatCard
          label={tAdmin("totalDownloads")}
          value={String(summary.downloads)}
          icon={DownloadIcon}
          accent="violet"
        />
        <StatCard
          label={tAdmin("storageUsed")}
          value={formatBytes(summary.totalSizeBytes)}
          icon={HardDriveIcon}
          accent="sky"
        />
      </div>

      <Panel>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative md:col-span-2">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className="pl-9"
              aria-label={t("searchPlaceholder")}
            />
          </div>

          <select
            value={urlStatus}
            onChange={(event) =>
              updateParams({ status: event.target.value, page: null })
            }
            aria-label={t("allStatuses")}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">{t("allStatuses")}</option>
            <option value="published">{t("statusPublished")}</option>
            <option value="draft">{t("statusDraft")}</option>
          </select>

          <select
            value={urlClassId}
            onChange={(event) =>
              updateParams({
                classId: event.target.value || null,
                subjectId: null,
                page: null,
              })
            }
            aria-label={t("allClasses")}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">{t("allClasses")}</option>
            {classes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={urlSubjectId}
              onChange={(event) =>
                updateParams({
                  subjectId: event.target.value || null,
                  page: null,
                })
              }
              aria-label={t("allSubjects")}
              className="h-9 w-full min-w-0 rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">{t("allSubjects")}</option>
              {filterSubjects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={clearFilters}
                title={t("clearFilters")}
                aria-label={t("clearFilters")}
              >
                <RotateCcwIcon aria-hidden="true" className="size-4" />
              </Button>
            ) : null}
          </div>
        </div>
      </Panel>

      <Panel flush>
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <AlertCircleIcon className="size-8 text-destructive" />
            <p className="text-sm font-medium text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              {t("retry")}
            </Button>
          </div>
        ) : notes.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <FileTextIcon aria-hidden="true" className="size-6" />
            </span>
            <h3 className="text-base font-semibold">{t("emptyTitle")}</h3>
            <p className="max-w-md text-xs text-muted-foreground">
              {t("emptyDescription")}
            </p>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
              >
                {t("clearFilters")}
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={openCreate}>
                <PlusIcon aria-hidden="true" className="size-4" />
                {tAdmin("uploadNote")}
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-border bg-muted/35 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Note</th>
                  <th className="px-4 py-3 font-medium">Academic</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Size</th>
                  <th className="px-4 py-3 text-right font-medium">
                    {t("downloads")}
                  </th>
                  <th className="px-4 py-3 font-medium">{t("updated")}</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {notes.map((note) => (
                  <tr
                    key={note.id}
                    className="transition-colors hover:bg-muted/25"
                  >
                    <td className="max-w-[300px] px-4 py-3">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <FileTextIcon aria-hidden="true" className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setPreviewNote(note)}
                            className="line-clamp-1 cursor-pointer text-left text-sm font-medium hover:text-primary"
                          >
                            {getNoteTitle(note, locale)}
                          </button>
                          <p className="truncate font-mono text-[11px] text-muted-foreground">
                            {note.fileName}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium">
                        {note.subjectName || t("general")}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {[note.className, note.chapterName]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          note.status === "published" ? "default" : "outline"
                        }
                      >
                        {note.status === "published"
                          ? t("statusPublished")
                          : t("statusDraft")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      {formatBytes(note.fileSizeBytes)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-medium tabular-nums">
                      {note.downloads}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
                      {formatNoteDate(note.updatedAt, locale)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setPreviewNote(note)}
                          title={t("preview")}
                          aria-label={t("preview")}
                        >
                          <EyeIcon aria-hidden="true" className="size-4" />
                        </Button>
                        <a
                          href={`/api/notes/${note.id}/file?download=1`}
                          title={t("download")}
                          aria-label={t("download")}
                          className={cn(
                            buttonVariants({
                              variant: "ghost",
                              size: "icon-sm",
                            }),
                          )}
                        >
                          <DownloadIcon aria-hidden="true" className="size-4" />
                        </a>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => toggleStatus(note)}
                          title={
                            note.status === "published"
                              ? tAdmin("unpublish")
                              : tAdmin("publish")
                          }
                          aria-label={
                            note.status === "published"
                              ? tAdmin("unpublish")
                              : tAdmin("publish")
                          }
                        >
                          {note.status === "published" ? (
                            <EyeOffIcon aria-hidden="true" className="size-4" />
                          ) : (
                            <CheckCircle2Icon
                              aria-hidden="true"
                              className="size-4"
                            />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => openEdit(note)}
                          title={tAdmin("editNote")}
                          aria-label={tAdmin("editNote")}
                        >
                          <PencilIcon aria-hidden="true" className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setDeleteTarget(note)}
                          title={tAdmin("delete")}
                          aria-label={tAdmin("delete")}
                        >
                          <Trash2Icon aria-hidden="true" className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta.totalPages > 1 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
            <p className="text-xs text-muted-foreground">
              {t("pageOf", {
                page: meta.page,
                totalPages: meta.totalPages,
              })}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!meta.hasPreviousPage}
                onClick={() =>
                  updateParams({
                    page: meta.page - 1 <= 1 ? null : String(meta.page - 1),
                  })
                }
              >
                {t("previousPage")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => updateParams({ page: String(meta.page + 1) })}
              >
                {t("nextPage")}
              </Button>
            </div>
          </div>
        ) : null}
      </Panel>

      {/* Upload / Edit Note Dialog */}
      <Dialog open={formOpen} onOpenChange={closeForm}>
        <DialogPopup className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingNote ? tAdmin("editNote") : tAdmin("uploadNote")}
            </DialogTitle>
            <DialogDescription>{tAdmin("description")}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="note-title-en">{tAdmin("titleEn")} *</Label>
                <Input
                  id="note-title-en"
                  value={titleEn}
                  onChange={(event) => setTitleEn(event.target.value)}
                  placeholder="e.g. BCS English Prepositions"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="note-title-bn">{tAdmin("titleBn")}</Label>
                <Input
                  id="note-title-bn"
                  value={titleBn}
                  onChange={(event) => setTitleBn(event.target.value)}
                  placeholder="যেমন: বিসিএস ইংরেজি প্রিপজিশন"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note-description">
                {tAdmin("descriptionLabel")}
              </Label>
              <Textarea
                id="note-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="note-class">{tAdmin("classLabel")}</Label>
                <select
                  id="note-class"
                  value={classId}
                  onChange={(event) => {
                    setClassId(event.target.value);
                    setSubjectId("");
                    setChapterId("");
                  }}
                  className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">—</option>
                  {classes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="note-subject">{tAdmin("subjectLabel")}</Label>
                <select
                  id="note-subject"
                  value={subjectId}
                  onChange={(event) => {
                    setSubjectId(event.target.value);
                    setChapterId("");
                  }}
                  className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">—</option>
                  {formSubjects.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="note-chapter">{tAdmin("chapterLabel")}</Label>
                <select
                  id="note-chapter"
                  value={chapterId}
                  onChange={(event) => setChapterId(event.target.value)}
                  disabled={!subjectId}
                  className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <option value="">—</option>
                  {formChapters.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="note-status">{tAdmin("statusLabel")}</Label>
                <select
                  id="note-status"
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as NoteStatus)
                  }
                  className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="published">{t("statusPublished")}</option>
                  <option value="draft">{t("statusDraft")}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="note-tags">{tAdmin("tagsLabel")}</Label>
                <Input
                  id="note-tags"
                  value={tagsInput}
                  onChange={(event) => setTagsInput(event.target.value)}
                  placeholder="bcs, grammar, revision"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note-pdf">
                {editingNote
                  ? tAdmin("replacePdfLabel")
                  : `${tAdmin("pdfFileLabel")} *`}
              </Label>
              <Input
                ref={fileInputRef}
                id="note-pdf"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(event) =>
                  handleFileChange(event.target.files?.[0] ?? null)
                }
                required={!editingNote}
              />
              {selectedFile ? (
                <p className="text-xs text-muted-foreground">
                  {selectedFile.name} ({formatBytes(selectedFile.size)})
                </p>
              ) : editingNote ? (
                <p className="text-xs text-muted-foreground">
                  Current: {editingNote.fileName} (
                  {formatBytes(editingNote.fileSizeBytes)})
                </p>
              ) : null}
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => closeForm(false)}
                disabled={submitting}
              >
                {tAdmin("cancel")}
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? editingNote
                    ? tAdmin("saving")
                    : tAdmin("uploading")
                  : editingNote
                    ? tAdmin("save")
                    : tAdmin("upload")}
              </Button>
            </DialogFooter>
          </form>
        </DialogPopup>
      </Dialog>

      {/* PDF Preview Dialog */}
      <Dialog
        open={Boolean(previewNote)}
        onOpenChange={(open) => {
          if (!open) setPreviewNote(null);
        }}
      >
        <DialogPopup className="flex h-[88vh] max-w-5xl flex-col">
          <DialogHeader>
            <DialogTitle className="line-clamp-1">
              {previewNote ? getNoteTitle(previewNote, locale) : t("preview")}
            </DialogTitle>
            <DialogDescription>
              {previewNote
                ? `${previewNote.fileName} · ${formatBytes(previewNote.fileSizeBytes)}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {previewNote ? (
            <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-border bg-muted/30">
              <iframe
                src={`/api/notes/${previewNote.id}/file`}
                title={getNoteTitle(previewNote, locale)}
                className="h-full w-full"
              />
            </div>
          ) : null}
          <DialogFooter className="flex-wrap gap-2">
            {previewNote ? (
              <>
                <a
                  href={`/api/notes/${previewNote.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                  )}
                >
                  <ExternalLinkIcon aria-hidden="true" className="size-4" />
                  {t("openInNewTab")}
                </a>
                <a
                  href={`/api/notes/${previewNote.id}/file?download=1`}
                  className={cn(buttonVariants({ size: "sm" }))}
                >
                  <DownloadIcon aria-hidden="true" className="size-4" />
                  {t("download")}
                </a>
              </>
            ) : null}
          </DialogFooter>
        </DialogPopup>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogPopup className="max-w-md">
          <DialogHeader>
            <DialogTitle>{tAdmin("deleteConfirmTitle")}</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? tAdmin("deleteConfirmDescription", {
                    title: getNoteTitle(deleteTarget, locale),
                  })
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              {tAdmin("cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleting}
            >
              <Trash2Icon aria-hidden="true" className="size-4" />
              {tAdmin("delete")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
