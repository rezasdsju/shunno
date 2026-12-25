"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  ArrowRightIcon,
  BookOpenIcon,
  Clock3Icon,
  ListChecksIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  SearchIcon,
  TimerResetIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createInstantExam, fetchInstantExamOptions } from "@/lib/api/client";
import { authClient } from "@/lib/auth-client";
import { createOwnedExam } from "@/lib/dashboard-api";
import { isAdminRole } from "@/lib/roles";
import type {
  InstantExamOptions,
  InstantExamScope,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

type ScopeMode = "subject" | "chapters";

const MAX_QUESTION_COUNT = 50;
const QUICK_COUNTS = [1, 5, 10, 20] as const;

export function ExaminationBuilder() {
  const t = useTranslations("Examinations");
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const userRole = (user as { role?: string | null } | undefined)?.role;
  const isStudent = Boolean(user) && !isAdminRole(userRole);
  const [options, setOptions] = useState<InstantExamOptions | null>(null);
  const [optionsStatus, setOptionsStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [optionsReloadKey, setOptionsReloadKey] = useState(0);
  const [mode, setMode] = useState<ScopeMode>("subject");
  const [subjectId, setSubjectId] = useState("");
  const [chapterSubjectId, setChapterSubjectId] = useState("");
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([]);
  const [chapterSearch, setChapterSearch] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [durationMinutes, setDurationMinutes] = useState(5);
  const [durationTouched, setDurationTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchInstantExamOptions({ signal: controller.signal })
      .then((result) => {
        if (cancelled) {
          return;
        }
        setOptions(result);
        setOptionsStatus("ready");

        const requestedMode =
          searchParams.get("mode") === "chapters" ? "chapters" : "subject";
        const requestedSubjectId = searchParams.get("subject")?.trim() ?? "";
        const requestedChapterIds = (
          searchParams.get("chapters") ??
          searchParams.get("chapter") ??
          ""
        )
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean);
        const requestedSubject = result.subjects.find(
          (subject) => subject.id === requestedSubjectId,
        );
        const matchedChapter = result.chapters.find((chapter) =>
          requestedChapterIds.includes(chapter.id),
        );

        if (requestedMode === "chapters") {
          setMode("chapters");
          const nextSubjectId =
            requestedSubject?.id ??
            matchedChapter?.subjectId ??
            result.subjects.find((subject) =>
              result.chapters.some(
                (chapter) => chapter.subjectId === subject.id,
              ),
            )?.id ??
            "";
          setChapterSubjectId(nextSubjectId);

          const validChapters = result.chapters.filter(
            (chapter) =>
              requestedChapterIds.includes(chapter.id) &&
              chapter.subjectId === nextSubjectId,
          );
          const nextChapterIds = validChapters.map((chapter) => chapter.id);
          setSelectedChapterIds(nextChapterIds);
          const requestedCount = Number(searchParams.get("count"));
          if (nextChapterIds.length > 0) {
            const available = validChapters.reduce(
              (total, chapter) => total + chapter.questionCount,
              0,
            );
            const nextCount = Math.max(
              1,
              Math.min(
                Number.isFinite(requestedCount) && requestedCount > 0
                  ? Math.round(requestedCount)
                  : questionCount,
                Math.min(available, MAX_QUESTION_COUNT),
              ),
            );
            setQuestionCount(nextCount);
            const requestedDuration = Number(searchParams.get("duration"));
            if (Number.isFinite(requestedDuration) && requestedDuration > 0) {
              setDurationMinutes(
                Math.max(1, Math.min(300, Math.round(requestedDuration))),
              );
              setDurationTouched(true);
            } else if (!durationTouched) {
              setDurationMinutes(nextCount);
            }
          }
        } else {
          setMode("subject");
          setChapterSubjectId(
            result.subjects.find((subject) =>
              result.chapters.some(
                (chapter) => chapter.subjectId === subject.id,
              ),
            )?.id ?? "",
          );
          if (requestedSubject) {
            setSubjectId(requestedSubject.id);
            const requestedCount = Number(searchParams.get("count"));
            const available = Math.min(
              requestedSubject.questionCount,
              MAX_QUESTION_COUNT,
            );
            const nextCount = Math.max(
              1,
              Math.min(
                Number.isFinite(requestedCount) && requestedCount > 0
                  ? Math.round(requestedCount)
                  : questionCount,
                available,
              ),
            );
            setQuestionCount(nextCount);
            const requestedDuration = Number(searchParams.get("duration"));
            if (Number.isFinite(requestedDuration) && requestedDuration > 0) {
              setDurationMinutes(
                Math.max(1, Math.min(300, Math.round(requestedDuration))),
              );
              setDurationTouched(true);
            } else if (!durationTouched) {
              setDurationMinutes(nextCount);
            }
          }
        }
      })
      .catch((error: unknown) => {
        if (cancelled || controller.signal.aborted) {
          return;
        }
        void error;
        setOptionsStatus("error");
        toast.error(t("builder.optionsErrorDescription"));
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // questionCount/durationTouched are read only for the first prefill.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionsReloadKey, searchParams, t]);

  const selectedSubject = useMemo(
    () => options?.subjects.find((subject) => subject.id === subjectId),
    [options, subjectId],
  );
  const selectedChapters = useMemo(
    () =>
      options?.chapters.filter((chapter) =>
        selectedChapterIds.includes(chapter.id),
      ) ?? [],
    [options, selectedChapterIds],
  );
  const availableCount =
    mode === "subject"
      ? (selectedSubject?.questionCount ?? 0)
      : selectedChapters.reduce(
          (total, chapter) => total + chapter.questionCount,
          0,
        );
  const maxQuestionCount =
    availableCount > 0
      ? Math.min(availableCount, MAX_QUESTION_COUNT)
      : MAX_QUESTION_COUNT;
  const hasScope =
    mode === "subject" ? Boolean(subjectId) : selectedChapterIds.length > 0;
  const chapterSubjects = useMemo(
    () =>
      options?.subjects.filter((subject) =>
        options.chapters.some((chapter) => chapter.subjectId === subject.id),
      ) ?? [],
    [options],
  );
  const filteredChapters = useMemo(() => {
    const query = chapterSearch.trim().toLowerCase();
    const chapters =
      options?.chapters.filter(
        (chapter) => chapter.subjectId === chapterSubjectId,
      ) ?? [];

    if (!query) {
      return chapters;
    }

    return chapters.filter(
      (chapter) =>
        chapter.name.toLowerCase().includes(query) ||
        chapter.subjectName.toLowerCase().includes(query),
    );
  }, [chapterSearch, chapterSubjectId, options]);

  function handleRetryOptions() {
    setOptionsStatus("loading");
    setOptionsReloadKey((current) => current + 1);
  }

  function updateQuestionCount(nextValue: number) {
    const value = Number.isFinite(nextValue)
      ? Math.round(nextValue)
      : 1;
    const clamped = Math.max(1, Math.min(value, maxQuestionCount));
    setQuestionCount(clamped);
    if (!durationTouched) {
      setDurationMinutes(clamped);
    }
  }

  function handleSubjectSelect(nextSubjectId: string) {
    setSubjectId(nextSubjectId);
    setSubmitError(null);
    const subject = options?.subjects.find(
      (item) => item.id === nextSubjectId,
    );
    const nextAvailable = subject?.questionCount ?? 0;
    if (nextAvailable > 0) {
      const nextCount = Math.max(
        1,
        Math.min(questionCount, Math.min(nextAvailable, MAX_QUESTION_COUNT)),
      );
      setQuestionCount(nextCount);
      if (!durationTouched) {
        setDurationMinutes(nextCount);
      }
    }
  }

  function toggleChapter(chapterId: string) {
    const nextIds = selectedChapterIds.includes(chapterId)
      ? selectedChapterIds.filter((id) => id !== chapterId)
      : [...selectedChapterIds, chapterId];
    setSelectedChapterIds(nextIds);
    setSubmitError(null);

    const nextAvailable =
      options?.chapters
        .filter((chapter) => nextIds.includes(chapter.id))
        .reduce((total, chapter) => total + chapter.questionCount, 0) ?? 0;

    if (nextAvailable > 0) {
      const nextCount = Math.max(
        1,
        Math.min(questionCount, Math.min(nextAvailable, MAX_QUESTION_COUNT)),
      );
      setQuestionCount(nextCount);
      if (!durationTouched) {
        setDurationMinutes(nextCount);
      }
    }
  }

  function handleModeChange(nextMode: ScopeMode) {
    setMode(nextMode);
    setSubmitError(null);
    if (nextMode === "chapters" && !chapterSubjectId && subjectId) {
      setChapterSubjectId(subjectId);
    }
    if (nextMode === "subject" && !subjectId && chapterSubjectId) {
      setSubjectId(chapterSubjectId);
    }
  }

  function handleChapterSubjectSelect(nextSubjectId: string) {
    if (nextSubjectId === chapterSubjectId) {
      return;
    }
    setChapterSubjectId(nextSubjectId);
    setSelectedChapterIds([]);
    setChapterSearch("");
    setSubmitError(null);
  }

  async function handleStartExam() {
    if (!hasScope || availableCount === 0 || availableCount < questionCount) {
      return;
    }

    const scope: InstantExamScope =
      mode === "subject"
        ? { type: "subject", subjectId }
        : { type: "chapters", chapterIds: selectedChapterIds };

    setSubmitting(true);
    setSubmitError(null);

    try {
      const input = {
        scope,
        questionCount,
        durationMinutes,
      };
      const session = isStudent
        ? await createOwnedExam(input)
        : await createInstantExam(input);
      router.push(`/examinations/${session.id}`);
    } catch (error: unknown) {
      const code =
        error && typeof error === "object" && "code" in error
          ? String((error as { code?: unknown }).code)
          : "";
      if (code === "INSUFFICIENT_QUESTIONS") {
        setSubmitError(t("builder.errorInsufficient"));
        toast.error(t("builder.errorInsufficient"), { duration: 5000 });
      } else {
        const message =
          error instanceof Error && error.message
            ? error.message
            : t("builder.errorGeneric");
        setSubmitError(message);
        toast.error(message, { duration: 5000 });
      }
      setSubmitting(false);
    }
  }

  const scopeLabel =
    mode === "subject"
      ? selectedSubject?.name ?? t("builder.subjectPlaceholder")
      : selectedChapters.length > 0
        ? selectedChapters.map((chapter) => chapter.name).join(", ")
        : t("builder.chaptersPlaceholder");

  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <section className="relative isolate overflow-hidden border-b border-border/60">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute -top-32 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl dark:bg-primary/15" />
          <div className="absolute top-10 right-0 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl dark:bg-violet-500/10" />
        </div>
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <Badge variant="secondary" className="rounded-full px-3 py-1">
            <ListChecksIcon aria-hidden="true" className="size-3.5" />
            {t("eyebrow")}
          </Badge>
          <h1 className="mt-4 max-w-3xl text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("description")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {optionsStatus === "loading" ? (
          <Card className="flex min-h-72 flex-col items-center justify-center gap-3 py-12 text-center">
            <LoaderCircleIcon
              aria-hidden="true"
              className="size-7 animate-spin text-primary"
            />
            <p role="status" className="text-sm text-muted-foreground">
              {t("builder.loadingOptions")}
            </p>
          </Card>
        ) : optionsStatus === "error" ? (
          <Card className="flex min-h-72 flex-col items-center justify-center gap-3 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <RefreshCwIcon aria-hidden="true" className="size-5" />
            </span>
            <h2 className="text-lg font-semibold">
              {t("builder.optionsErrorTitle")}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {t("builder.optionsErrorDescription")}
            </p>
            <Button type="button" variant="outline" onClick={handleRetryOptions}>
              <RefreshCwIcon aria-hidden="true" className="size-4" />
              {t("builder.retry")}
            </Button>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(17rem,0.65fr)] lg:items-start">
            <Card className="gap-0 overflow-hidden py-0">
              <CardHeader className="border-b border-border/60 px-5 py-5 sm:px-6">
                <CardTitle className="text-lg">
                  {t("builder.scopeTitle")}
                </CardTitle>
                <CardDescription>
                  {t("builder.scopeDescription")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 p-5 sm:p-6">
                <div
                  role="group"
                  aria-label={t("builder.scopeTitle")}
                  className="grid gap-2 rounded-2xl border border-border/70 bg-muted/30 p-1.5 sm:grid-cols-2"
                >
                  <button
                    type="button"
                    aria-pressed={mode === "subject"}
                    onClick={() => handleModeChange("subject")}
                    className={cn(
                      "inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      mode === "subject"
                        ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                        : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
                    )}
                  >
                    <BookOpenIcon aria-hidden="true" className="size-4" />
                    {t("builder.subjectTab")}
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === "chapters"}
                    onClick={() => handleModeChange("chapters")}
                    className={cn(
                      "inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      mode === "chapters"
                        ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                        : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
                    )}
                  >
                    <ListChecksIcon aria-hidden="true" className="size-4" />
                    {t("builder.chaptersTab")}
                  </button>
                </div>

                {mode === "subject" ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label>{t("builder.subjectLabel")}</Label>
                      <span className="text-xs text-muted-foreground">
                        {t("builder.subjectHint")}
                      </span>
                    </div>
                    {options && options.subjects.length > 0 ? (
                      <div
                        role="radiogroup"
                        aria-label={t("builder.subjectLabel")}
                        className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
                      >
                        {options.subjects.map((subject) => {
                          const selected = subject.id === subjectId;
                          return (
                            <button
                              key={subject.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => handleSubjectSelect(subject.id)}
                              className={cn(
                                "group flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                selected
                                  ? "border-primary/50 bg-primary/5 shadow-sm"
                                  : "border-border/70 bg-background hover:border-primary/30 hover:bg-muted/40",
                              )}
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-foreground">
                                  {subject.name}
                                </span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {t("builder.availableCount", {
                                    count: subject.questionCount,
                                  })}
                                </span>
                              </span>
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                                  selected
                                    ? "border-primary bg-primary"
                                    : "border-border bg-background group-hover:border-primary/40",
                                )}
                              >
                                {selected ? (
                                  <span className="size-1.5 rounded-full bg-primary-foreground" />
                                ) : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                        {t("builder.noQuestionsForScope")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label>{t("builder.subjectLabel")}</Label>
                      <span className="text-xs text-muted-foreground">
                        {t("builder.subjectHint")}
                      </span>
                    </div>
                    {chapterSubjects.length > 0 ? (
                      <div
                        role="radiogroup"
                        aria-label={t("builder.subjectLabel")}
                        className="grid max-h-44 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
                      >
                        {chapterSubjects.map((subject) => {
                          const selected = subject.id === chapterSubjectId;
                          return (
                            <button
                              key={subject.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() =>
                                handleChapterSubjectSelect(subject.id)
                              }
                              className={cn(
                                "group flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                selected
                                  ? "border-primary/50 bg-primary/5 shadow-sm"
                                  : "border-border/70 bg-background hover:border-primary/30 hover:bg-muted/40",
                              )}
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-foreground">
                                  {subject.name}
                                </span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {t("builder.availableCount", {
                                    count: subject.questionCount,
                                  })}
                                </span>
                              </span>
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                                  selected
                                    ? "border-primary bg-primary"
                                    : "border-border bg-background group-hover:border-primary/40",
                                )}
                              >
                                {selected ? (
                                  <span className="size-1.5 rounded-full bg-primary-foreground" />
                                ) : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                        {t("builder.noQuestionsForScope")}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <Label htmlFor="chapter-search">
                        {t("builder.chaptersLabel")}
                      </Label>
                      <span className="text-xs text-muted-foreground">
                        {t("builder.selectedChapters", {
                          count: selectedChapterIds.length,
                        })}
                      </span>
                    </div>
                    <div className="relative">
                      <SearchIcon
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        id="chapter-search"
                        value={chapterSearch}
                        onChange={(event) =>
                          setChapterSearch(event.target.value)
                        }
                        placeholder={t("builder.chapterSearchPlaceholder")}
                        className="pl-9"
                        disabled={!chapterSubjectId}
                      />
                    </div>
                    {filteredChapters.length > 0 ? (
                      <div className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                        {filteredChapters.map((chapter) => {
                          const selected = selectedChapterIds.includes(
                            chapter.id,
                          );
                          return (
                            <label
                              key={chapter.id}
                              className={cn(
                                "flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition-all focus-within:ring-2 focus-within:ring-ring has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                                selected
                                  ? "border-primary/50 bg-primary/5 shadow-sm"
                                  : "border-border/70 bg-background hover:border-primary/30 hover:bg-muted/40",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={selected}
                                onChange={() => toggleChapter(chapter.id)}
                                className="mt-0.5 size-4 shrink-0 accent-primary"
                              />
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-foreground">
                                  {chapter.name}
                                </span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {chapter.subjectName} ·{" "}
                                  {t("builder.availableCount", {
                                    count: chapter.questionCount,
                                  })}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                        {t("builder.noQuestionsForScope")}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid gap-5 border-t border-border/60 pt-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="question-count">
                      {t("builder.questionCountLabel")}
                    </Label>
                    <Input
                      id="question-count"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={maxQuestionCount}
                      value={questionCount}
                      onChange={(event) =>
                        updateQuestionCount(Number(event.target.value))
                      }
                    />
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t("builder.questionCountHint", {
                        max: maxQuestionCount,
                      })}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {QUICK_COUNTS.filter(
                        (value) => value <= maxQuestionCount,
                      ).map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => updateQuestionCount(value)}
                          aria-pressed={questionCount === value}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            questionCount === value
                              ? "border-primary/50 bg-primary/10 text-primary"
                              : "border-border/70 text-muted-foreground hover:bg-muted",
                          )}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="duration-minutes">
                      {t("builder.durationLabel")}
                    </Label>
                    <Input
                      id="duration-minutes"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={300}
                      value={durationMinutes}
                      onChange={(event) => {
                        const parsed = Number(event.target.value);
                        const next = Number.isFinite(parsed)
                          ? Math.max(1, Math.min(300, Math.round(parsed)))
                          : 1;
                        setDurationMinutes(next);
                        setDurationTouched(true);
                      }}
                    />
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t("builder.durationHint")}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-1 h-7 rounded-full px-2.5 text-xs"
                      onClick={() => {
                        setDurationMinutes(Math.max(1, questionCount));
                        setDurationTouched(false);
                      }}
                    >
                      <TimerResetIcon aria-hidden="true" className="size-3.5" />
                      {t("builder.resetDuration")}
                    </Button>
                  </div>
                </div>

                {hasScope && availableCount === 0 ? (
                  <p
                    role="status"
                    className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
                  >
                    {t("builder.noQuestionsForScope")}
                  </p>
                ) : null}

                {submitError ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                  >
                    {submitError}
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card className="gap-0 py-0 lg:sticky lg:top-24">
              <CardHeader className="border-b border-border/60 px-5 py-5">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock3Icon aria-hidden="true" className="size-4 text-primary" />
                  {t("builder.summaryTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <dl className="space-y-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted-foreground">
                      {t("builder.summaryScope")}
                    </dt>
                    <dd className="max-w-[65%] text-right font-medium text-foreground">
                      {scopeLabel}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">
                      {t("builder.summaryQuestions")}
                    </dt>
                    <dd className="font-medium text-foreground">
                      {hasScope && availableCount > 0
                        ? questionCount
                        : "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">
                      {t("builder.summaryDuration")}
                    </dt>
                    <dd className="font-medium text-foreground">
                      {t("builder.minutes", { count: durationMinutes })}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">
                      {t("builder.summaryAvailable")}
                    </dt>
                    <dd className="font-medium text-foreground">
                      {hasScope
                        ? t("builder.availableCount", {
                            count: availableCount,
                          })
                        : "—"}
                    </dd>
                  </div>
                </dl>
                <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  {t("builder.summaryNote")}
                </p>
                <Button
                  type="button"
                  size="lg"
                  className="h-11 w-full rounded-xl text-sm font-semibold"
                  disabled={
                    !hasScope ||
                    availableCount === 0 ||
                    availableCount < questionCount ||
                    submitting
                  }
                  onClick={() => void handleStartExam()}
                >
                  {submitting ? (
                    <LoaderCircleIcon
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  ) : (
                    <ArrowRightIcon aria-hidden="true" className="size-4" />
                  )}
                  {submitting ? t("builder.starting") : t("builder.start")}
                </Button>
                {!hasScope ? (
                  <p className="text-center text-xs text-muted-foreground">
                    {t("builder.selectScopeFirst")}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        )}
      </section>
    </main>
  );
}
