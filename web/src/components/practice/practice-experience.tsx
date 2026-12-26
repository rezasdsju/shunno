"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  BookOpenIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  CircleAlertIcon,
  LoaderCircleIcon,
  PenLineIcon,
  RefreshCwIcon,
  XCircleIcon,
} from "lucide-react";
import { QuestionMetaBadges } from "@/components/shared/question-meta-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  fetchPracticeOptions,
  fetchPracticeQuestions,
  submitPracticeAnswer,
} from "@/lib/api/client";
import type {
  PracticeChapterOption,
  PracticeOptions,
  PracticeQuestionMeta,
  PracticeSubjectOption,
  PracticeAnswerReview,
  PublicQuestion,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const SELECT_CLASSNAMES =
  "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-10 w-full rounded-xl border bg-background px-3 py-2 text-sm shadow-xs outline-none transition-colors focus-visible:ring-[3px]";

type LoadedState =
  | { key: string; status: "error" }
  | {
      key: string;
      status: "success";
      questions: PublicQuestion[];
      meta: PracticeQuestionMeta;
    };

type QuestionCardProps = {
  question: PublicQuestion;
  index: number;
  selected: number[];
  review?: PracticeAnswerReview;
  submitting: boolean;
  error?: string;
  onToggleOption: (optionIndex: number) => void;
  onSubmit: () => void;
};

function QuestionCard({
  question,
  index,
  selected,
  review,
  submitting,
  error,
  onToggleOption,
  onSubmit,
}: QuestionCardProps) {
  const t = useTranslations("Practice");
  const tDifficulty = useTranslations("QuestionBank.difficulty");
  const tTypes = useTranslations("QuestionBank.types");
  const isMultiple = question.type === "multiple_choice";
  const answered = Boolean(review);

  return (
    <Card className="gap-4 py-5 shadow-sm">
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">#{index + 1}</Badge>
          <QuestionMetaBadges
            subjectName={question.subjectName}
            chapterName={question.chapterName}
            examSources={question.examSources}
            marksLabel={t("marks", { count: question.marks })}
          />
          <Badge variant="info">{tDifficulty(question.difficulty)}</Badge>
          <Badge variant="outline">{tTypes(question.type)}</Badge>
        </div>

        <h3 className="text-base leading-relaxed font-semibold text-foreground sm:text-lg">
          {question.question}
        </h3>

        <div
          role={isMultiple ? "group" : "radiogroup"}
          aria-label={t("optionsLabel")}
          className="grid gap-2"
        >
          {question.options.map((option, optionIndex) => {
            const isSelected = selected.includes(optionIndex);
            const isCorrect = review?.correctIndexes.includes(optionIndex);
            const isWrongSelection =
              answered && isSelected && !isCorrect;

            return (
              <button
                key={`${question.id}-${optionIndex}`}
                type="button"
                role={isMultiple ? "checkbox" : "radio"}
                aria-checked={isSelected}
                disabled={answered || submitting}
                onClick={() => onToggleOption(optionIndex)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm leading-relaxed transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
                  isCorrect
                    ? "border-emerald-500/55 bg-emerald-500/[0.08] text-foreground"
                    : isWrongSelection
                      ? "border-destructive/55 bg-destructive/[0.07] text-foreground"
                      : isSelected
                        ? "border-primary/55 bg-primary/[0.07] shadow-sm"
                        : "border-border/70 bg-muted/25 hover:border-primary/35 hover:bg-muted/45",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                    isMultiple && "rounded-md",
                    isCorrect
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : isWrongSelection
                        ? "border-destructive bg-destructive text-white"
                        : isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-background text-muted-foreground",
                  )}
                >
                  {isCorrect ? (
                    <CheckCircle2Icon className="size-3.5" />
                  ) : isWrongSelection ? (
                    <XCircleIcon className="size-3.5" />
                  ) : (
                    String.fromCharCode(65 + optionIndex)
                  )}
                </span>
                <span className="min-w-0 flex-1">{option}</span>
                {isCorrect ? (
                  <span className="shrink-0 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                    {t("correctLabel")}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </p>
        ) : null}

        {!answered ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {isMultiple ? t("multipleHint") : t("singleHint")}
            </p>
            <Button
              type="button"
              onClick={onSubmit}
              disabled={selected.length === 0 || submitting}
              className="min-w-28 rounded-xl"
            >
              {submitting ? (
                <LoaderCircleIcon
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : (
                <CheckCircle2Icon aria-hidden="true" className="size-4" />
              )}
              {submitting ? t("submitting") : t("submitAnswer")}
            </Button>
          </div>
        ) : null}

        {review ? (
          <div
            role="status"
            className={cn(
              "space-y-3 rounded-xl border p-4",
              review.correct
                ? "border-emerald-500/35 bg-emerald-500/[0.06]"
                : "border-destructive/35 bg-destructive/[0.05]",
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                  review.correct
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-destructive/15 text-destructive",
                )}
              >
                {review.correct ? (
                  <CheckCircle2Icon aria-hidden="true" className="size-3.5" />
                ) : (
                  <XCircleIcon aria-hidden="true" className="size-3.5" />
                )}
                {review.correct ? t("correct") : t("incorrect")}
              </span>
              <p className="text-xs text-muted-foreground">
                {t("correctAnswer")}:{" "}
                <span className="font-semibold text-foreground">
                  {review.correctIndexes
                    .map((correctIndex) => question.options[correctIndex])
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {t("solution")}
              </p>
              <p className="text-sm leading-relaxed text-foreground/90">
                {review.explanation ?? t("noExplanation")}
              </p>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function LoadingCards() {
  const t = useTranslations("Practice");
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{t("loadingQuestions")}</span>
      <div
        aria-hidden="true"
        className="grid gap-4 md:grid-cols-2"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm"
          >
            <div className="flex gap-2">
              <span className="h-5 w-16 rounded-full bg-muted motion-safe:animate-pulse" />
              <span className="h-5 w-20 rounded-full bg-muted motion-safe:animate-pulse" />
              <span className="h-5 w-24 rounded-full bg-muted motion-safe:animate-pulse" />
            </div>
            <div className="mt-4 h-5 w-4/5 rounded bg-muted motion-safe:animate-pulse" />
            <div className="mt-4 space-y-2">
              <span className="block h-10 rounded-xl bg-muted motion-safe:animate-pulse" />
              <span className="block h-10 rounded-xl bg-muted motion-safe:animate-pulse" />
              <span className="block h-10 rounded-xl bg-muted motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PracticeExperience() {
  const t = useTranslations("Practice");
  const locale = useLocale();
  const isBangla = locale === "bn";

  const [options, setOptions] = useState<PracticeOptions | null>(null);
  const [optionsStatus, setOptionsStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [optionsReloadKey, setOptionsReloadKey] = useState(0);

  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");

  const [loaded, setLoaded] = useState<LoadedState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const [selectedByQuestion, setSelectedByQuestion] = useState<
    Record<string, number[]>
  >({});
  const [reviewByQuestion, setReviewByQuestion] = useState<
    Record<string, PracticeAnswerReview>
  >({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [questionErrors, setQuestionErrors] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchPracticeOptions({ signal: controller.signal })
      .then((result) => {
        if (cancelled) {
          return;
        }
        setOptions(result);
        setOptionsStatus("ready");
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) {
          return;
        }
        setOptionsStatus("error");
        toast.error(t("optionsErrorDescription"));
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [optionsReloadKey, t]);

  const selectedSubject = useMemo(
    () => options?.subjects.find((subject) => subject.id === subjectId),
    [options, subjectId],
  );

  const chaptersForSubject = useMemo<PracticeChapterOption[]>(() => {
    if (!options) {
      return [];
    }
    if (!subjectId) {
      return options.chapters;
    }
    return options.chapters.filter((chapter) => chapter.subjectId === subjectId);
  }, [options, subjectId]);

  const selectionKey =
    subjectId || chapterId
      ? `${subjectId}|${chapterId}|${reloadKey}`
      : "";
  const currentLoaded =
    selectionKey && loaded?.key === selectionKey ? loaded : null;
  const loadingQuestions = Boolean(selectionKey) && currentLoaded === null;
  const hasSelection = Boolean(subjectId || chapterId);

  useEffect(() => {
    if (!selectionKey) {
      return;
    }

    const controller = new AbortController();
    const requestKey = selectionKey;

    fetchPracticeQuestions(
      {
        subjectId: subjectId || undefined,
        chapterId: chapterId || undefined,
        limit: PAGE_SIZE,
      },
      { signal: controller.signal },
    )
      .then((page) => {
        if (controller.signal.aborted) {
          return;
        }
        setLoaded({
          key: requestKey,
          status: "success",
          questions: page.questions,
          meta: page.meta,
        });
      })
      .catch(() => {
        if (controller.signal.aborted) {
          return;
        }
        setLoaded({ key: requestKey, status: "error" });
        toast.error(t("questionsErrorDescription"));
      });

    return () => controller.abort();
  }, [chapterId, selectionKey, subjectId, t]);

  const handleSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId);
    setChapterId("");
    setLoadMoreError(null);
    setQuestionErrors({});
  };

  const handleChapterChange = (nextChapterId: string) => {
    setChapterId(nextChapterId);
    setLoadMoreError(null);
    setQuestionErrors({});
  };

  const handleToggleOption = (question: PublicQuestion, optionIndex: number) => {
    if (reviewByQuestion[question.id]) {
      return;
    }
    const isMultiple = question.type === "multiple_choice";
    setSelectedByQuestion((current) => {
      const existing = current[question.id] ?? [];
      const next = isMultiple
        ? existing.includes(optionIndex)
          ? existing.filter((value) => value !== optionIndex)
          : [...existing, optionIndex].sort((a, b) => a - b)
        : [optionIndex];
      return { ...current, [question.id]: next };
    });
    setQuestionErrors((current) => {
      if (!current[question.id]) {
        return current;
      }
      return { ...current, [question.id]: "" };
    });
  };

  const handleSubmitAnswer = async (question: PublicQuestion) => {
    const selectedIndexes = selectedByQuestion[question.id] ?? [];
    if (selectedIndexes.length === 0 || submittingId) {
      return;
    }
    setSubmittingId(question.id);
    setQuestionErrors((current) => ({ ...current, [question.id]: "" }));
    try {
      const review = await submitPracticeAnswer(question.id, selectedIndexes);
      setReviewByQuestion((current) => ({
        ...current,
        [question.id]: review,
      }));
    } catch (error: unknown) {
      setQuestionErrors((current) => ({
        ...current,
        [question.id]:
          error instanceof Error && error.message
            ? error.message
            : t("submitError"),
      }));
      toast.error(t("submitError"), {
        description:
          error instanceof Error && error.message ? error.message : undefined,
        duration: 5000,
      });
    } finally {
      setSubmittingId(null);
    }
  };

  const handleLoadMore = async () => {
    if (
      loadingMore ||
      !currentLoaded ||
      currentLoaded.status !== "success" ||
      !currentLoaded.meta.hasMore
    ) {
      return;
    }
    const existingIds = currentLoaded.questions.map((question) => question.id);
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await fetchPracticeQuestions({
        subjectId: subjectId || undefined,
        chapterId: chapterId || undefined,
        limit: PAGE_SIZE,
        exclude: existingIds.join(","),
      });
      setLoaded((previous) => {
        if (
          !previous ||
          previous.key !== selectionKey ||
          previous.status !== "success"
        ) {
          return previous;
        }
        const existingSet = new Set(
          previous.questions.map((question) => question.id),
        );
        const appended = page.questions.filter(
          (question) => !existingSet.has(question.id),
        );
        return {
          ...previous,
          questions: [...previous.questions, ...appended],
          meta: page.meta,
        };
      });
    } catch {
      setLoadMoreError(t("loadMoreError"));
      toast.error(t("loadMoreError"));
    } finally {
      setLoadingMore(false);
    }
  };

  const subjects = options?.subjects ?? [];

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
        <div
          lang={locale}
          className={cn(
            "mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8",
            isBangla && "font-bengali",
          )}
        >
          <Badge variant="secondary" className="rounded-full px-3 py-1">
            <PenLineIcon aria-hidden="true" className="size-3.5" />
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
          <Card className="flex min-h-40 flex-col items-center justify-center gap-3 py-10 text-center">
            <LoaderCircleIcon
              aria-hidden="true"
              className="size-6 animate-spin text-primary"
            />
            <p role="status" className="text-sm text-muted-foreground">
              {t("loadingOptions")}
            </p>
          </Card>
        ) : optionsStatus === "error" ? (
          <Card className="flex min-h-56 flex-col items-center justify-center gap-3 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <RefreshCwIcon aria-hidden="true" className="size-5" />
            </span>
            <h2 className="text-lg font-semibold">{t("optionsErrorTitle")}</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {t("optionsErrorDescription")}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOptionsStatus("loading");
                setOptionsReloadKey((current) => current + 1);
              }}
            >
              <RefreshCwIcon aria-hidden="true" className="size-4" />
              {t("retry")}
            </Button>
          </Card>
        ) : (
          <>
            <Card className="gap-0 overflow-hidden py-0">
              <CardContent className="p-4 sm:p-5">
                <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="practice-subject"
                      className="text-sm font-medium"
                    >
                      {t("subjectLabel")}
                    </label>
                    <select
                      id="practice-subject"
                      value={subjectId}
                      onChange={(event) =>
                        handleSubjectChange(event.target.value)
                      }
                      className={SELECT_CLASSNAMES}
                    >
                      <option value="">{t("selectSubject")}</option>
                      {subjects.map((subject: PracticeSubjectOption) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.name} ({subject.className}) ·{" "}
                          {t("questionCount", {
                            count: subject.questionCount,
                          })}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="practice-chapter"
                      className="text-sm font-medium"
                    >
                      {t("chapterLabel")}
                    </label>
                    <select
                      id="practice-chapter"
                      value={chapterId}
                      onChange={(event) =>
                        handleChapterChange(event.target.value)
                      }
                      disabled={!subjectId}
                      className={cn(
                        SELECT_CLASSNAMES,
                        !subjectId && "cursor-not-allowed opacity-60",
                      )}
                    >
                      <option value="">
                        {t("allChapters")}
                      </option>
                      {chaptersForSubject.map((chapter) => (
                        <option key={chapter.id} value={chapter.id}>
                          {chapter.name} ·{" "}
                          {t("questionCount", {
                            count: chapter.questionCount,
                          })}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 md:justify-end">
                    {hasSelection ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 rounded-xl"
                        onClick={() => {
                          setSubjectId("");
                          setChapterId("");
                          setLoaded(null);
                          setQuestionErrors({});
                        }}
                      >
                        {t("reset")}
                      </Button>
                    ) : null}
                  </div>
                </div>
                {selectedSubject ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {t("selectedSubjectHint", {
                      subject: selectedSubject.name,
                      className: selectedSubject.className,
                    })}
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {t("selectHint")}
                  </p>
                )}
              </CardContent>
            </Card>

            {!hasSelection ? (
              <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-border/80 bg-card/50 px-6 py-14 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <BookOpenIcon aria-hidden="true" className="size-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-foreground">
                  {t("chooseTitle")}
                </h2>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  {t("chooseDescription")}
                </p>
              </div>
            ) : null}

            {hasSelection && loadingQuestions ? <LoadingCards /> : null}

            {hasSelection &&
            currentLoaded?.status === "error" ? (
              <div
                role="alert"
                className="mt-8 flex flex-col items-center rounded-2xl border border-destructive/20 bg-destructive/5 px-6 py-12 text-center"
              >
                <h2 className="text-lg font-semibold text-foreground">
                  {t("questionsErrorTitle")}
                </h2>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  {t("questionsErrorDescription")}
                </p>
                <Button
                  type="button"
                  className="mt-5"
                  onClick={() => setReloadKey((value) => value + 1)}
                >
                  <RefreshCwIcon aria-hidden="true" className="size-4" />
                  {t("retry")}
                </Button>
              </div>
            ) : null}

            {currentLoaded?.status === "success" ? (
              <>
                <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground" role="status">
                    {t("loadedSummary", {
                      shown: currentLoaded.questions.length,
                      available: currentLoaded.meta.available,
                    })}
                  </p>
                  {currentLoaded.meta.remaining > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {t("remainingCount", {
                        count: currentLoaded.meta.remaining,
                      })}
                    </p>
                  ) : null}
                </div>

                {currentLoaded.questions.length === 0 ? (
                  <div className="mt-4 flex flex-col items-center rounded-2xl border border-border/70 bg-card/60 px-6 py-12 text-center">
                    <CircleAlertIcon
                      aria-hidden="true"
                      className="size-8 text-muted-foreground"
                    />
                    <h2 className="mt-4 text-lg font-semibold text-foreground">
                      {t("emptyTitle")}
                    </h2>
                    <p className="mt-2 max-w-md text-sm text-muted-foreground">
                      {t("emptyDescription")}
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {currentLoaded.questions.map((question, index) => (
                      <QuestionCard
                        key={question.id}
                        question={question}
                        index={index}
                        selected={selectedByQuestion[question.id] ?? []}
                        review={reviewByQuestion[question.id]}
                        submitting={submittingId === question.id}
                        error={
                          questionErrors[question.id] || undefined
                        }
                        onToggleOption={(optionIndex) =>
                          handleToggleOption(question, optionIndex)
                        }
                        onSubmit={() => void handleSubmitAnswer(question)}
                      />
                    ))}
                  </div>
                )}

                {loadMoreError ? (
                  <p
                    role="alert"
                    className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-center text-sm text-destructive"
                  >
                    {loadMoreError}
                  </p>
                ) : null}

                {currentLoaded.questions.length > 0 &&
                currentLoaded.meta.hasMore ? (
                  <div className="mt-6 flex justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      className="min-w-44 rounded-xl"
                      disabled={loadingMore}
                      onClick={() => void handleLoadMore()}
                    >
                      {loadingMore ? (
                        <LoaderCircleIcon
                          aria-hidden="true"
                          className="size-4 animate-spin"
                        />
                      ) : (
                        <ChevronDownIcon
                          aria-hidden="true"
                          className="size-4"
                        />
                      )}
                      {loadingMore ? t("loadingMore") : t("loadMore")}
                    </Button>
                  </div>
                ) : null}
              </>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
}
