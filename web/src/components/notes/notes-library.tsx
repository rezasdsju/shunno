"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircleIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  FileTextIcon,
  LockIcon,
  RotateCcwIcon,
  SearchIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import {
  formatBytes,
  formatNoteDate,
  getNoteTitle,
  type NoteItem,
  type NotesListResponse,
  type NotesOptions,
} from "./notes-types";

const PAGE_LIMIT = 12;

type NotesLibraryProps = {
  embedded?: boolean;
};

export function NotesLibrary({ embedded = false }: NotesLibraryProps) {
  const t = useTranslations("Notes");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session, isPending: sessionPending } = authClient.useSession();

  const urlQuery = searchParams.get("q") ?? "";
  const urlClassId = searchParams.get("classId") ?? "";
  const urlSubjectId = searchParams.get("subjectId") ?? "";
  const urlChapterId = searchParams.get("chapterId") ?? "";
  const urlPage = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [options, setOptions] = useState<NotesOptions>({
    classes: [],
    subjects: [],
    chapters: [],
  });
  const [notes, setNotes] = useState<NoteItem[]>([]);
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
  const [previewNote, setPreviewNote] = useState<NoteItem | null>(null);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value) {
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
    if (trimmed === urlQuery) {
      return;
    }
    const timer = setTimeout(() => {
      updateParams({ q: trimmed || null, page: null });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, updateParams, urlQuery]);

  // Fetch filter options for logged-in user
  useEffect(() => {
    if (!session?.user) {
      return;
    }
    let cancelled = false;
    fetch("/api/notes/options", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: NotesOptions } | null) => {
        if (!cancelled && payload?.data) {
          setOptions(payload.data);
        }
      })
      .catch(() => {
        // Non-fatal; filters stay empty
      });
    return () => {
      cancelled = true;
    };
  }, [session?.user, reloadKey]);

  const requestKey = `${urlPage}|${urlQuery}|${urlClassId}|${urlSubjectId}|${urlChapterId}|${reloadKey}`;
  const loading = Boolean(session?.user) && loadedKey !== requestKey;

  // Fetch notes from Express via BFF
  useEffect(() => {
    if (sessionPending || !session?.user) {
      return;
    }
    let cancelled = false;

    const params = new URLSearchParams();
    params.set("page", String(urlPage));
    params.set("limit", String(PAGE_LIMIT));
    if (urlQuery) params.set("q", urlQuery);
    if (urlClassId) params.set("classId", urlClassId);
    if (urlSubjectId) params.set("subjectId", urlSubjectId);
    if (urlChapterId) params.set("chapterId", urlChapterId);

    fetch(`/api/notes?${params.toString()}`, { cache: "no-store" })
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
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : t("loadError"));
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedKey(requestKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    requestKey,
    session?.user,
    sessionPending,
    t,
    urlChapterId,
    urlClassId,
    urlPage,
    urlQuery,
    urlSubjectId,
  ]);

  const filteredSubjects = useMemo(() => {
    if (!urlClassId) return options.subjects;
    return options.subjects.filter((s) => s.classId === urlClassId);
  }, [options.subjects, urlClassId]);

  const filteredChapters = useMemo(() => {
    if (!urlSubjectId) return options.chapters;
    return options.chapters.filter((c) => c.subjectId === urlSubjectId);
  }, [options.chapters, urlSubjectId]);

  const hasActiveFilters = Boolean(
    urlQuery || urlClassId || urlSubjectId || urlChapterId,
  );

  const clearFilters = () => {
    setSearchInput("");
    updateParams({
      q: null,
      classId: null,
      subjectId: null,
      chapterId: null,
      page: null,
    });
  };

  if (sessionPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!session?.user) {
    return (
      <Card className="mx-auto max-w-xl border-border/70 text-center">
        <CardHeader className="items-center space-y-3 pb-3">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <LockIcon aria-hidden="true" className="size-6" />
          </span>
          <CardTitle className="text-2xl">{t("authRequiredTitle")}</CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            {t("authRequiredDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/login?next=/notes"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            {t("loginCta")}
          </Link>
          <Link
            href="/register"
            className={cn(buttonVariants({ size: "lg" }))}
          >
            {t("registerCta")}
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn("space-y-6", locale === "bn" && "font-bengali")}>
      {!embedded ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            {t("eyebrow")}
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("title")}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("description")}
          </p>
        </div>
      ) : null}

      <Card className="border-border/70">
        <CardContent className="grid gap-3 pt-5 md:grid-cols-2 lg:grid-cols-5">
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
            value={urlClassId}
            onChange={(event) =>
              updateParams({
                classId: event.target.value || null,
                subjectId: null,
                chapterId: null,
                page: null,
              })
            }
            aria-label={t("allClasses")}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">{t("allClasses")}</option>
            {options.classes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.noteCount})
              </option>
            ))}
          </select>

          <select
            value={urlSubjectId}
            onChange={(event) =>
              updateParams({
                subjectId: event.target.value || null,
                chapterId: null,
                page: null,
              })
            }
            aria-label={t("allSubjects")}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">{t("allSubjects")}</option>
            {filteredSubjects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.noteCount})
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={urlChapterId}
              onChange={(event) =>
                updateParams({
                  chapterId: event.target.value || null,
                  page: null,
                })
              }
              aria-label={t("allChapters")}
              className="h-9 w-full min-w-0 rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">{t("allChapters")}</option>
              {filteredChapters.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.noteCount})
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
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-52 w-full rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <Card className="border-destructive/30">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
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
          </CardContent>
        </Card>
      ) : notes.length === 0 ? (
        <Card className="border-border/70">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <FileTextIcon aria-hidden="true" className="size-6" />
            </span>
            <h2 className="text-lg font-semibold">{t("emptyTitle")}</h2>
            <p className="max-w-md text-sm text-muted-foreground">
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
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <Card
                key={note.id}
                className="flex flex-col justify-between border-border/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                <CardHeader className="space-y-3 pb-3">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <FileTextIcon aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <CardTitle className="line-clamp-2 text-base leading-snug">
                        {getNoteTitle(note, locale)}
                      </CardTitle>
                      <div className="flex flex-wrap gap-1.5">
                        {note.subjectName ? (
                          <Badge variant="secondary">{note.subjectName}</Badge>
                        ) : (
                          <Badge variant="secondary">{t("general")}</Badge>
                        )}
                        {note.chapterName ? (
                          <Badge variant="outline">{note.chapterName}</Badge>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {note.description ? (
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {note.description}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {t("fileSize")}: {formatBytes(note.fileSizeBytes)}
                    </span>
                    <span>
                      {t("downloads")}: {note.downloads}
                    </span>
                    <span>
                      {t("updated")}: {formatNoteDate(note.updatedAt, locale)}
                    </span>
                  </div>

                  {note.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {note.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      className="flex-1"
                      onClick={() => setPreviewNote(note)}
                    >
                      <EyeIcon aria-hidden="true" className="size-4" />
                      {t("preview")}
                    </Button>
                    <a
                      href={`/api/notes/${note.id}/file?download=1`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "flex-1",
                      )}
                    >
                      <DownloadIcon aria-hidden="true" className="size-4" />
                      {t("download")}
                    </a>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {meta.totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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
        </>
      )}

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
                ? [
                    previewNote.className,
                    previewNote.subjectName,
                    previewNote.chapterName,
                    formatBytes(previewNote.fileSizeBytes),
                  ]
                    .filter(Boolean)
                    .join(" · ")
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
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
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
    </div>
  );
}
