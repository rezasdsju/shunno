"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  CheckIcon,
  Clock3Icon,
  FileQuestionIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  TimerIcon,
  TrophyIcon,
  XIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ApiError,
  fetchInstantExamSession,
  submitInstantExam,
} from "@/lib/api/client";
import { authClient } from "@/lib/auth-client";
import {
  fetchOwnedExamSession,
  submitOwnedExam,
} from "@/lib/dashboard-api";
import { isAdminRole } from "@/lib/roles";
import type {
  InstantExamResult,
  InstantExamSession,
  PublicQuestion,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error" | "notFound" | "expired";

function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds,
    ).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
}

function isMultipleAnswer(question: PublicQuestion): boolean {
  return question.type === "multiple_choice";
}

function getOptionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

export function ExamRunner({ sessionId }: { sessionId: string }) {
  const t = useTranslations("Examinations.runner");
  const {
    data: authSession,
    isPending: authPending,
  } = authClient.useSession();
  const user = authSession?.user;
  const userRole = (user as { role?: string | null } | undefined)?.role;
  const isStudent = Boolean(user) && !isAdminRole(userRole);
  const [session, setSession] = useState<InstantExamSession | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const deadlineRef = useRef<number | null>(null);
  const submittedRef = useRef(false);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    if (authPending) {
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const request = isStudent
      ? fetchOwnedExamSession(sessionId)
      : fetchInstantExamSession(sessionId, { signal: controller.signal });

    request
      .then((result) => {
        if (cancelled) {
          return;
        }

        setSession(result);

        if (result.status === "submitted" && result.result) {
          submittedRef.current = true;
          deadlineRef.current = null;
          setRemainingSeconds(0);
          setLoadState("ready");
          return;
        }

        const serverNow = Date.parse(result.serverTime);
        const expiresAt = Date.parse(result.expiresAt);
        const remainingMs =
          Number.isFinite(serverNow) && Number.isFinite(expiresAt)
            ? Math.max(0, expiresAt - serverNow)
            : result.durationSeconds * 1000;
        deadlineRef.current = Date.now() + remainingMs;
        setRemainingSeconds(Math.ceil(remainingMs / 1000));
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled || controller.signal.aborted) {
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setLoadState("notFound");
          return;
        }
        setLoadState("error");
        toast.error(t("errorDescription"));
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [authPending, isStudent, reloadKey, sessionId, t]);

  useEffect(() => {
    if (loadState !== "ready" || !session || session.status !== "active") {
      return;
    }

    const tick = () => {
      if (deadlineRef.current === null) {
        return;
      }
      setRemainingSeconds(
        Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)),
      );
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [loadState, session]);

  const submitExam = useCallback(
    async (options: { auto?: boolean } = {}) => {
      if (
        !session ||
        submittedRef.current ||
        session.status !== "active" ||
        submitting
      ) {
        return;
      }

      submittedRef.current = true;
      setSubmitting(true);
      setSubmitError(null);
      setDialogOpen(false);

      const payload = {
        answers: session.questions
          .map((question) => ({
            questionId: question.id,
            selectedIndexes: [...(answers[question.id] ?? [])].sort(
              (left, right) => left - right,
            ),
          }))
          .filter((answer) => answer.selectedIndexes.length > 0),
      };

      try {
        const submitted = isStudent
          ? await submitOwnedExam(session.id, payload)
          : await submitInstantExam(session.id, payload);
        setSession(submitted);
        setRemainingSeconds(0);
      } catch (error: unknown) {
        submittedRef.current = false;
        if (
          error instanceof ApiError &&
          (error.code === "EXAM_EXPIRED" || error.status === 410)
        ) {
          setLoadState("expired");
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setLoadState("notFound");
          return;
        }
        setSubmitError(
          error instanceof Error && error.message
            ? error.message
            : t("submitErrorGeneric"),
        );
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : t("submitErrorGeneric"),
          { duration: 5000 },
        );
        if (!options.auto) {
          setDialogOpen(false);
        }
      } finally {
        setSubmitting(false);
      }
    },
    [answers, isStudent, session, submitting, t],
  );

  useEffect(() => {
    if (
      loadState === "ready" &&
      session?.status === "active" &&
      remainingSeconds === 0 &&
      !autoSubmittedRef.current &&
      !submittedRef.current
    ) {
      autoSubmittedRef.current = true;
      void submitExam({ auto: true });
    }
  }, [loadState, remainingSeconds, session, submitExam]);

  const answeredCount = useMemo(() => {
    if (!session) {
      return 0;
    }
    return session.questions.filter(
      (question) => (answers[question.id]?.length ?? 0) > 0,
    ).length;
  }, [answers, session]);

  function handleRetry() {
    submittedRef.current = false;
    autoSubmittedRef.current = false;
    deadlineRef.current = null;
    setLoadState("loading");
    setSubmitError(null);
    setSession(null);
    setAnswers({});
    setRemainingSeconds(null);
    setDialogOpen(false);
    setReloadKey((current) => current + 1);
  }

  function toggleOption(question: PublicQuestion, optionIndex: number) {
    if (
      !session ||
      session.status !== "active" ||
      submitting ||
      remainingSeconds === 0
    ) {
      return;
    }

    setSubmitError(null);
    setAnswers((current) => {
      const selected = current[question.id] ?? [];

      if (isMultipleAnswer(question)) {
        const next = selected.includes(optionIndex)
          ? selected.filter((index) => index !== optionIndex)
          : [...selected, optionIndex];
        return { ...current, [question.id]: next.sort((a, b) => a - b) };
      }

      return { ...current, [question.id]: [optionIndex] };
    });
  }

  if (loadState === "loading") {
    return (
      <main id="main-content" tabIndex={-1} className="outline-none">
        <div className="mx-auto flex min-h-[70svh] max-w-3xl flex-col items-center justify-center gap-4 px-4 py-16 text-center sm:px-6">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <LoaderCircleIcon
              aria-hidden="true"
              className="size-7 animate-spin"
            />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {t("loadingTitle")}
            </h1>
            <p role="status" className="mt-2 text-sm text-muted-foreground">
              {t("loadingDescription")}
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (loadState === "error" || loadState === "notFound" || loadState === "expired") {
    const content = {
      error: {
        icon: AlertTriangleIcon,
        title: t("errorTitle"),
        description: t("errorDescription"),
        tone: "bg-destructive/10 text-destructive",
      },
      notFound: {
        icon: FileQuestionIcon,
        title: t("notFoundTitle"),
        description: t("notFoundDescription"),
        tone: "bg-muted text-muted-foreground",
      },
      expired: {
        icon: TimerIcon,
        title: t("expiredTitle"),
        description: t("expiredDescription"),
        tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
      },
    }[loadState];
    const StatusIcon = content.icon;

    return (
      <main id="main-content" tabIndex={-1} className="outline-none">
        <div className="mx-auto flex min-h-[70svh] max-w-xl items-center px-4 py-16 sm:px-6">
          <Card className="w-full">
            <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
              <span
                className={cn(
                  "flex size-14 items-center justify-center rounded-2xl",
                  content.tone,
                )}
              >
                <StatusIcon aria-hidden="true" className="size-7" />
              </span>
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-foreground">
                  {content.title}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {content.description}
                </p>
              </div>
              <div className="mt-2 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                {loadState === "error" ? (
                  <Button type="button" onClick={handleRetry}>
                    <RefreshCwIcon aria-hidden="true" />
                    {t("retry")}
                  </Button>
                ) : null}
                <Link
                  href="/examinations"
                  className={cn(
                    buttonVariants({
                      variant: loadState === "error" ? "outline" : "default",
                    }),
                    "h-10 rounded-xl px-4",
                  )}
                >
                  {loadState === "expired" ? (
                    <RotateCcwIcon aria-hidden="true" />
                  ) : (
                    <ArrowLeftIcon aria-hidden="true" />
                  )}
                  {loadState === "expired" ? t("startNew") : t("backToSetup")}
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  if (!session) {
    return null;
  }

  if (session.status === "submitted" && session.result) {
    return <ExamResultView session={session} result={session.result} />;
  }

  const timeIsZero = remainingSeconds === 0;
  const optionsLocked = submitting || timeIsZero;
  const timerUrgent =
    remainingSeconds !== null &&
    remainingSeconds <= 60 &&
    remainingSeconds > 0;
  const unansweredCount = session.questions.length - answeredCount;
  const progressPercent =
    session.questions.length > 0
      ? Math.round((answeredCount / session.questions.length) * 100)
      : 0;

  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <section className="relative isolate overflow-hidden border-b border-border/60">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute -top-32 left-1/2 h-80 w-[38rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl dark:bg-primary/15" />
        </div>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <Link
            href="/examinations"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            {t("backToSetup")}
          </Link>

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <Badge variant="secondary" className="rounded-full px-3 py-1">
                <TimerIcon aria-hidden="true" className="size-3.5" />
                {t("eyebrow")}
              </Badge>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {t("title")}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("description")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] lg:min-w-[26rem]">
              <div
                className={cn(
                  "flex items-center gap-3 rounded-2xl border px-4 py-3",
                  timerUrgent || timeIsZero
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-border/70 bg-card text-foreground",
                )}
              >
                <Clock3Icon aria-hidden="true" className="size-5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    {t("timerLabel")}
                  </p>
                  <p
                    className="font-mono text-2xl leading-tight font-semibold tabular-nums"
                    aria-label={t("timerAria", {
                      time: formatClock(remainingSeconds ?? 0),
                    })}
                  >
                    {formatClock(remainingSeconds ?? 0)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-2 rounded-2xl border border-border/70 bg-card px-4 py-3">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-foreground">
                    {t("answered", {
                      answered: answeredCount,
                      total: session.questions.length,
                    })}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {progressPercent}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={t("progressLabel")}
                  aria-valuemin={0}
                  aria-valuemax={session.questions.length}
                  aria-valuenow={answeredCount}
                  className="h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {timeIsZero ? (
          <div
            role="status"
            className="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-4 text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:text-amber-100"
          >
            <div className="flex items-start gap-3">
              <TimerIcon
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0"
              />
              <div>
                <p className="text-sm font-semibold">{t("timeUpTitle")}</p>
                <p className="mt-0.5 text-sm opacity-85">
                  {t("timeUpDescription")}
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              className="h-9 shrink-0 rounded-xl"
              disabled={submitting}
              onClick={() => void submitExam()}
            >
              {submitting ? (
                <LoaderCircleIcon
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : (
                <CheckCircle2Icon aria-hidden="true" className="size-4" />
              )}
              {submitting ? t("submitting") : t("timeUpSubmit")}
            </Button>
          </div>
        ) : null}

        {submitError ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3.5 text-destructive"
          >
            <AlertTriangleIcon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0"
            />
            <div className="text-sm">
              <p className="font-semibold">{t("submitErrorTitle")}</p>
              <p className="mt-0.5 leading-relaxed opacity-90">
                {submitError}
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          {session.questions.map((question, questionIndex) => {
            const selected = answers[question.id] ?? [];
            const multiple = isMultipleAnswer(question);

            return (
              <article
                key={question.id}
                aria-labelledby={`exam-question-${question.id}`}
                className="flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                      {questionIndex + 1}
                    </span>
                    <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      {t("questionLabel", { number: questionIndex + 1 })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="muted">{question.subjectName}</Badge>
                    {question.chapterName ? (
                      <Badge variant="muted">{question.chapterName}</Badge>
                    ) : null}
                    <Badge variant="outline">
                      {t("marks", { count: question.marks })}
                    </Badge>
                  </div>
                </div>

                <h2
                  id={`exam-question-${question.id}`}
                  className="mt-4 text-base leading-relaxed font-medium text-foreground"
                >
                  {question.question}
                </h2>
                <p className="mt-2 text-xs text-muted-foreground">
                  {multiple ? t("multipleHint") : t("singleHint")}
                </p>

                <div
                  role={multiple ? "group" : "radiogroup"}
                  aria-label={t("questionLabel", { number: questionIndex + 1 })}
                  className="mt-4 flex flex-1 flex-col gap-2.5"
                >
                  {question.options.map((option, optionIndex) => {
                    const isSelected = selected.includes(optionIndex);

                    return (
                      <button
                        key={`${question.id}-${optionIndex}`}
                        type="button"
                        role={multiple ? "checkbox" : "radio"}
                        aria-checked={isSelected}
                        disabled={optionsLocked}
                        onClick={() => toggleOption(question, optionIndex)}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-75",
                          isSelected
                            ? "border-primary/60 bg-primary/5 shadow-sm"
                            : "border-border/70 bg-background hover:border-primary/35 hover:bg-muted/40",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-0.5 flex size-4.5 shrink-0 items-center justify-center border transition-colors",
                            multiple ? "rounded-[5px]" : "rounded-full",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background",
                          )}
                        >
                          {isSelected ? (
                            multiple ? (
                              <CheckIcon className="size-3" />
                            ) : (
                              <span className="size-1.5 rounded-full bg-primary-foreground" />
                            )
                          ) : null}
                        </span>
                        <span className="min-w-0 leading-relaxed text-foreground">
                          <span className="mr-1.5 font-semibold text-muted-foreground">
                            {getOptionLetter(optionIndex)}.
                          </span>
                          {option}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>

        <div className="sticky bottom-4 z-10 mt-6 flex flex-col gap-3 rounded-2xl border border-border/70 bg-background/90 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-muted-foreground">
            {t("answered", {
              answered: answeredCount,
              total: session.questions.length,
            })}
          </div>
          <Button
            type="button"
            size="lg"
            className="h-11 rounded-xl px-5 text-sm font-semibold"
            disabled={submitting}
            onClick={() => setDialogOpen(true)}
          >
            {submitting ? (
              <LoaderCircleIcon
                aria-hidden="true"
                className="size-4 animate-spin"
              />
            ) : (
              <CheckCircle2Icon aria-hidden="true" className="size-4" />
            )}
            {submitting ? t("submitting") : t("submit")}
          </Button>
        </div>
      </section>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!submitting) {
            setDialogOpen(open);
          }
        }}
      >
        <DialogPopup showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t("submitDialogTitle")}</DialogTitle>
            <DialogDescription>
              {t("submitDialogDescription", {
                answered: answeredCount,
                total: session.questions.length,
              })}
            </DialogDescription>
          </DialogHeader>
          {unansweredCount > 0 ? (
            <p className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-3 text-sm text-amber-900 dark:text-amber-100">
              {t("submitDialogUnanswered", { count: unansweredCount })}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => setDialogOpen(false)}
            >
              {t("submitDialogCancel")}
            </Button>
            <Button
              type="button"
              disabled={submitting}
              onClick={() => void submitExam()}
            >
              {submitting ? (
                <LoaderCircleIcon
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : (
                <CheckCircle2Icon aria-hidden="true" className="size-4" />
              )}
              {submitting ? t("submitting") : t("submitDialogConfirm")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </main>
  );
}

function ExamResultView({
  session,
  result,
}: {
  session: InstantExamSession;
  result: InstantExamResult;
}) {
  const tResult = useTranslations("Examinations.runner.result");
  const reviewByQuestionId = useMemo(
    () => new Map(result.answers.map((answer) => [answer.questionId, answer])),
    [result.answers],
  );
  const minutes = Math.floor(result.timeSpentSeconds / 60);
  const seconds = result.timeSpentSeconds % 60;
  const scoreTone =
    result.percent >= 80
      ? "text-emerald-600 dark:text-emerald-400"
      : result.percent >= 50
        ? "text-amber-600 dark:text-amber-400"
        : "text-destructive";

  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <section className="relative isolate overflow-hidden border-b border-border/60">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute -top-32 left-1/2 h-80 w-[38rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl dark:bg-primary/15" />
        </div>
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <Badge variant="secondary" className="rounded-full px-3 py-1">
            <TrophyIcon aria-hidden="true" className="size-3.5" />
            {tResult("eyebrow")}
          </Badge>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {tResult("title")}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {tResult("description")}
          </p>

          <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">
                {tResult("score")}
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                {tResult("scoreValue", {
                  score: result.score,
                  total: result.totalMarks,
                })}
              </p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">
                {tResult("percent")}
              </p>
              <p
                className={cn(
                  "mt-1.5 text-2xl font-semibold tracking-tight",
                  scoreTone,
                )}
              >
                {tResult("percentValue", { percent: result.percent })}
              </p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">
                {tResult("correct")}
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                {tResult("correctValue", {
                  correct: result.correctCount,
                  total: result.totalCount,
                })}
              </p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted-foreground">
                {tResult("timeSpent")}
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                {tResult("timeValue", { minutes, seconds })}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link
              href="/examinations"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 rounded-xl px-5 text-sm font-semibold",
              )}
            >
              <RotateCcwIcon aria-hidden="true" className="size-4" />
              {tResult("tryAgain")}
            </Link>
            <Link
              href="/question-bank"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 rounded-xl px-5 text-sm font-semibold",
              )}
            >
              <ArrowLeftIcon aria-hidden="true" className="size-4" />
              {tResult("browseQuestionBank")}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {tResult("reviewTitle")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {tResult("reviewDescription")}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          {session.questions.map((question, questionIndex) => {
            const review = reviewByQuestionId.get(question.id);
            const selectedIndexes = review?.selectedIndexes ?? [];
            const correctIndexes = review?.correctIndexes ?? [];
            const isCorrect = review?.correct ?? false;
            const marksAwarded = review?.marksAwarded ?? 0;

            return (
              <article
                key={question.id}
                className="flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                      {questionIndex + 1}
                    </span>
                    <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      {tResult("questionLabel", { number: questionIndex + 1 })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={isCorrect ? "success" : "destructive"}>
                      {isCorrect ? (
                        <CheckIcon aria-hidden="true" />
                      ) : (
                        <XIcon aria-hidden="true" />
                      )}
                      {isCorrect
                        ? tResult("correctBadge")
                        : tResult("incorrectBadge")}
                    </Badge>
                    {marksAwarded > 0 ? (
                      <Badge variant="outline">
                        {tResult("marksAwarded", { count: marksAwarded })}
                      </Badge>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge variant="muted">{question.subjectName}</Badge>
                  {question.chapterName ? (
                    <Badge variant="muted">{question.chapterName}</Badge>
                  ) : null}
                </div>

                <h3 className="mt-3 text-base leading-relaxed font-medium text-foreground">
                  {question.question}
                </h3>

                {selectedIndexes.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-dashed border-border px-3.5 py-2.5 text-sm text-muted-foreground">
                    {tResult("unanswered")}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-1 flex-col gap-2.5">
                  {question.options.map((option, optionIndex) => {
                    const isCorrectOption =
                      correctIndexes.includes(optionIndex);
                    const isSelected = selectedIndexes.includes(optionIndex);
                    const isWrongSelection = isSelected && !isCorrectOption;

                    return (
                      <div
                        key={`${question.id}-review-${optionIndex}`}
                        className={cn(
                          "flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm",
                          isCorrectOption
                            ? "border-emerald-500/45 bg-emerald-500/10"
                            : isWrongSelection
                              ? "border-destructive/45 bg-destructive/10"
                              : "border-border/70 bg-background",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold",
                            isCorrectOption
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : isWrongSelection
                                ? "border-destructive bg-destructive text-white"
                                : "border-border bg-background text-muted-foreground",
                          )}
                        >
                          {isCorrectOption ? (
                            <CheckIcon className="size-3" />
                          ) : isWrongSelection ? (
                            <XIcon className="size-3" />
                          ) : (
                            getOptionLetter(optionIndex)
                          )}
                        </span>
                        <span className="min-w-0 flex-1 leading-relaxed text-foreground">
                          <span className="mr-1.5 font-semibold text-muted-foreground">
                            {getOptionLetter(optionIndex)}.
                          </span>
                          {option}
                        </span>
                        <span className="flex shrink-0 flex-wrap justify-end gap-1">
                          {isSelected ? (
                            <Badge
                              variant={
                                isCorrectOption ? "success" : "destructive"
                              }
                            >
                              {tResult("yourAnswer")}
                            </Badge>
                          ) : null}
                          {isCorrectOption ? (
                            <Badge variant="success">
                              {tResult("correctAnswer")}
                            </Badge>
                          ) : null}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-xl bg-muted/45 px-4 py-3">
                  <p className="text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    {tResult("explanation")}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                    {review?.explanation ?? tResult("noExplanation")}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
