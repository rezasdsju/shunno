"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  InboxIcon,
  RefreshCwIcon,
  SearchIcon,
} from "lucide-react";
import { QuestionMetaBadges } from "@/components/shared/question-meta-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchPublicChapters,
  fetchPublicQuestions,
  fetchPublicSubjects,
} from "@/lib/api/client";
import type {
  Difficulty,
  PaginatedResponse,
  PublicChapter,
  PublicQuestion,
  PublicSubject,
  QuestionType,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

const DIFFICULTIES: readonly Difficulty[] = ["easy", "medium", "hard"];

const QUESTION_TYPES: readonly QuestionType[] = [
  "mcq",
  "single_choice",
  "multiple_choice",
  "true_false",
];

const SELECT_CLASSNAMES =
  "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs outline-none transition-colors focus-visible:ring-[3px]";

type AppliedQuery = {
  page: number;
  q: string;
  difficulty?: Difficulty;
  type?: QuestionType;
  subjectId?: string;
  chapterId?: string;
};

type LoadedState =
  | { key: string; status: "error" }
  | {
      key: string;
      status: "success";
      result: PaginatedResponse<PublicQuestion>;
    };

function parsePage(value: string | null): number {
  if (!value) {
    return 1;
  }

  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

function isDifficulty(value: string | null): value is Difficulty {
  return value !== null && DIFFICULTIES.includes(value as Difficulty);
}

function isQuestionType(value: string | null): value is QuestionType {
  return value !== null && QUESTION_TYPES.includes(value as QuestionType);
}

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

function parseObjectId(value: string | null): string | undefined {
  return value && OBJECT_ID_PATTERN.test(value) ? value : undefined;
}

function readAppliedQuery(searchParams: URLSearchParams): AppliedQuery {
  const difficulty = searchParams.get("difficulty");
  const type = searchParams.get("type");

  return {
    page: parsePage(searchParams.get("page")),
    q: searchParams.get("q")?.trim() ?? "",
    difficulty: isDifficulty(difficulty) ? difficulty : undefined,
    type: isQuestionType(type) ? type : undefined,
    subjectId: parseObjectId(searchParams.get("subjectId")),
    chapterId: parseObjectId(searchParams.get("chapterId")),
  };
}

function QuestionCard({ question }: { question: PublicQuestion }) {
  const t = useTranslations("QuestionBank");

  return (
    <Card className="gap-4 py-5 shadow-sm">
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <QuestionMetaBadges
            subjectName={question.subjectName}
            chapterName={question.chapterName}
            examSources={question.examSources}
            marksLabel={t("card.marks", { count: question.marks })}
          />
          <Badge variant="info">
            {t(`difficulty.${question.difficulty}`)}
          </Badge>
          <Badge variant="outline">{t(`types.${question.type}`)}</Badge>
        </div>

        <h3 className="text-base leading-relaxed font-semibold text-foreground sm:text-lg">
          {question.question}
        </h3>

        <ol
          aria-label={t("card.optionsLabel")}
          className="grid gap-2 sm:grid-cols-2"
        >
          {question.options.map((option, index) => (
            <li
              key={`${question.id}-${index}`}
              className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-sm leading-relaxed"
            >
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-background text-[11px] font-semibold text-muted-foreground ring-1 ring-border"
              >
                {index < 26 ? String.fromCharCode(65 + index) : index + 1}
              </span>
              <span>{option}</span>
            </li>
          ))}
        </ol>

        <p className="text-xs text-muted-foreground">
          {t("card.answerHidden")}
        </p>
      </CardContent>
    </Card>
  );
}

function QuestionBankFilters({
  initialQuery,
  initialDifficulty,
  initialType,
  initialSubjectId,
  initialChapterId,
  subjects,
  chapters,
}: {
  initialQuery: string;
  initialDifficulty?: Difficulty;
  initialType?: QuestionType;
  initialSubjectId?: string;
  initialChapterId?: string;
  subjects: PublicSubject[];
  chapters: PublicChapter[];
}) {
  const t = useTranslations("QuestionBank");
  const pathname = usePathname();
  const router = useRouter();
  const [draftQuery, setDraftQuery] = useState(initialQuery);
  const [draftDifficulty, setDraftDifficulty] = useState<Difficulty | "">(
    initialDifficulty ?? "",
  );
  const [draftType, setDraftType] = useState<QuestionType | "">(
    initialType ?? "",
  );
  const [draftSubjectId, setDraftSubjectId] = useState(
    initialSubjectId ?? "",
  );
  const [draftChapterId, setDraftChapterId] = useState(
    initialChapterId ?? "",
  );
  const hasActiveFilters = Boolean(
    initialQuery ||
      initialDifficulty ||
      initialType ||
      initialSubjectId ||
      initialChapterId,
  );

  const filteredChapters = useMemo(() => {
    if (!draftSubjectId) {
      return chapters;
    }
    return chapters.filter(
      (chapter) => chapter.subjectId === draftSubjectId,
    );
  }, [chapters, draftSubjectId]);

  function navigate(next: {
    query?: string;
    difficulty?: Difficulty | "";
    type?: QuestionType | "";
    subjectId?: string;
    chapterId?: string;
  }) {
    const nextParams = new URLSearchParams();
    const trimmedQuery = (next.query ?? draftQuery).trim();
    const nextSubjectId = next.subjectId ?? draftSubjectId;
    const nextChapterId = next.chapterId ?? draftChapterId;
    const nextDifficulty = next.difficulty ?? draftDifficulty;
    const nextType = next.type ?? draftType;

    if (trimmedQuery) {
      nextParams.set("q", trimmedQuery);
    }
    if (nextSubjectId) {
      nextParams.set("subjectId", nextSubjectId);
    }
    if (nextChapterId) {
      nextParams.set("chapterId", nextChapterId);
    }
    if (nextDifficulty) {
      nextParams.set("difficulty", nextDifficulty);
    }
    if (nextType) {
      nextParams.set("type", nextType);
    }

    const queryString = nextParams.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate({});
  }

  function resetFilters() {
    router.push(pathname, { scroll: false });
  }

  return (
    <form
      role="search"
      aria-label={t("filters.heading")}
      onSubmit={applyFilters}
      className="mt-8 rounded-2xl border border-border/70 bg-card/70 p-4 shadow-sm backdrop-blur-sm sm:p-5"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:items-end">
        <div className="space-y-1.5 md:col-span-2 xl:col-span-1">
          <Label htmlFor="question-search">{t("filters.search")}</Label>
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="question-search"
              name="q"
              type="search"
              value={draftQuery}
              maxLength={100}
              onChange={(event) => setDraftQuery(event.target.value)}
              placeholder={t("filters.searchPlaceholder")}
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="question-subject">{t("filters.subject")}</Label>
          <select
            id="question-subject"
            name="subjectId"
            value={draftSubjectId}
            onChange={(event) => {
              const nextSubjectId = event.target.value;
              setDraftSubjectId(nextSubjectId);
              setDraftChapterId("");
              navigate({ subjectId: nextSubjectId, chapterId: "" });
            }}
            className={SELECT_CLASSNAMES}
          >
            <option value="">{t("filters.allSubjects")}</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name} · {subject.className}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="question-chapter">{t("filters.chapter")}</Label>
          <select
            id="question-chapter"
            name="chapterId"
            value={draftChapterId}
            onChange={(event) => {
              const nextChapterId = event.target.value;
              setDraftChapterId(nextChapterId);
              navigate({ chapterId: nextChapterId });
            }}
            className={SELECT_CLASSNAMES}
          >
            <option value="">{t("filters.allChapters")}</option>
            {filteredChapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.name}
                {draftSubjectId ? "" : ` · ${chapter.subjectName}`}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="question-difficulty">{t("filters.difficulty")}</Label>
          <select
            id="question-difficulty"
            name="difficulty"
            value={draftDifficulty}
            onChange={(event) => {
              const nextDifficulty = event.target.value as Difficulty | "";
              setDraftDifficulty(nextDifficulty);
              navigate({ difficulty: nextDifficulty });
            }}
            className={SELECT_CLASSNAMES}
          >
            <option value="">{t("filters.all")}</option>
            {DIFFICULTIES.map((value) => (
              <option key={value} value={value}>
                {t(`difficulty.${value}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="question-type">{t("filters.type")}</Label>
          <select
            id="question-type"
            name="type"
            value={draftType}
            onChange={(event) => {
              const nextType = event.target.value as QuestionType | "";
              setDraftType(nextType);
              navigate({ type: nextType });
            }}
            className={SELECT_CLASSNAMES}
          >
            <option value="">{t("filters.all")}</option>
            {QUESTION_TYPES.map((value) => (
              <option key={value} value={value}>
                {t(`types.${value}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 md:justify-end xl:items-end">
          <Button type="submit" className="h-9 px-4">
            <SearchIcon aria-hidden="true" className="size-4" />
            {t("filters.apply")}
          </Button>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="outline"
              className="h-9 px-4"
              onClick={resetFilters}
            >
              {t("filters.reset")}
            </Button>
          ) : null}
        </div>
      </div>
    </form>
  );
}

function LoadingState() {
  const t = useTranslations("QuestionBank");

  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{t("states.loading")}</span>
      <div aria-hidden="true" className="grid gap-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border/70 bg-card p-5 shadow-sm"
          >
            <div className="flex flex-wrap gap-2">
              <span className="h-5 w-20 rounded-full bg-muted motion-safe:animate-pulse" />
              <span className="h-5 w-24 rounded-full bg-muted motion-safe:animate-pulse" />
              <span className="h-5 w-16 rounded-full bg-muted motion-safe:animate-pulse" />
            </div>
            <div className="mt-4 h-5 w-4/5 rounded bg-muted motion-safe:animate-pulse" />
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <span className="h-10 rounded-lg bg-muted motion-safe:animate-pulse" />
              <span className="h-10 rounded-lg bg-muted motion-safe:animate-pulse" />
              <span className="h-10 rounded-lg bg-muted motion-safe:animate-pulse" />
              <span className="h-10 rounded-lg bg-muted motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function QuestionBankExperience() {
  const t = useTranslations("QuestionBank");
  const language = useLocale();
  const isBangla = language === "bn";
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();
  const appliedQuery = readAppliedQuery(new URLSearchParams(searchParamsString));
  const { page, q, difficulty, type, subjectId, chapterId } = appliedQuery;
  const filterKey = `${q}|${difficulty ?? ""}|${type ?? ""}|${subjectId ?? ""}|${chapterId ?? ""}`;
  const requestKey = `${filterKey}|${page}`;

  const [subjects, setSubjects] = useState<PublicSubject[]>([]);
  const [chapters, setChapters] = useState<PublicChapter[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetchPublicSubjects({ limit: 100 }, { signal: controller.signal }),
      fetchPublicChapters({ limit: 100 }, { signal: controller.signal }),
    ])
      .then(([subjectResult, chapterResult]) => {
        if (controller.signal.aborted) {
          return;
        }
        setSubjects(subjectResult.data);
        setChapters(chapterResult.data);
      })
      .catch(() => {
        // Academic filters remain usable with the search/filter inputs if
        // the lookup fails; question results show their own error state.
      });

    return () => controller.abort();
  }, []);

  const [loaded, setLoaded] = useState<LoadedState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const effectiveRequestKey = `${requestKey}|${reloadKey}`;
  const currentLoaded =
    loaded?.key === effectiveRequestKey ? loaded : null;

  useEffect(() => {
    const controller = new AbortController();

    fetchPublicQuestions(
      {
        page,
        limit: PAGE_SIZE,
        q: q || undefined,
        difficulty,
        type,
        subjectId,
        chapterId,
      },
      { signal: controller.signal },
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setLoaded({
            key: effectiveRequestKey,
            status: "success",
            result,
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoaded({ key: effectiveRequestKey, status: "error" });
        }
      });

    return () => controller.abort();
  }, [
    page,
    q,
    difficulty,
    type,
    subjectId,
    chapterId,
    effectiveRequestKey,
  ]);

  const hasActiveFilters = Boolean(
    q || difficulty || type || subjectId || chapterId,
  );

  function clearFilters() {
    router.push(pathname, { scroll: false });
  }

  function goToPage(nextPage: number) {
    const nextParams = new URLSearchParams(searchParamsString);

    if (nextPage <= 1) {
      nextParams.delete("page");
    } else {
      nextParams.set("page", String(nextPage));
    }

    const queryString = nextParams.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  }

  return (
    <div
      lang={language}
      className={cn(
        "mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8",
        isBangla && "font-bengali",
      )}
    >
      <header className="max-w-3xl">
        <Badge>{t("eyebrow")}</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
          {t("title")}
        </h1>
        <p
          className={cn(
            "mt-3 text-sm text-muted-foreground sm:text-base",
            isBangla ? "leading-[1.85]" : "leading-relaxed",
          )}
        >
          {t("description")}
        </p>
      </header>

      <QuestionBankFilters
        key={filterKey}
        initialQuery={q}
        initialDifficulty={difficulty}
        initialType={type}
        initialSubjectId={subjectId}
        initialChapterId={chapterId}
        subjects={subjects}
        chapters={chapters}
      />

      <section
        id="question-bank-results"
        aria-live="polite"
        aria-busy={currentLoaded === null}
        className="mt-8"
      >
        {currentLoaded === null ? <LoadingState /> : null}

        {currentLoaded?.status === "error" ? (
          <div
            role="alert"
            className="flex flex-col items-center rounded-2xl border border-destructive/20 bg-destructive/5 px-6 py-12 text-center"
          >
            <h2 className="text-lg font-semibold text-foreground">
              {t("states.errorTitle")}
            </h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {t("states.errorDescription")}
            </p>
            <Button
              type="button"
              className="mt-5"
              onClick={() => setReloadKey((value) => value + 1)}
            >
              <RefreshCwIcon aria-hidden="true" className="size-4" />
              {t("states.retry")}
            </Button>
          </div>
        ) : null}

        {currentLoaded?.status === "success" &&
        currentLoaded.result.data.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-border/70 bg-card/60 px-6 py-12 text-center">
            <InboxIcon
              aria-hidden="true"
              className="size-8 text-muted-foreground"
            />
            <h2 className="mt-4 text-lg font-semibold text-foreground">
              {t("states.emptyTitle")}
            </h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {t("states.emptyDescription")}
            </p>
            {hasActiveFilters || page > 1 ? (
              <Button
                type="button"
                variant="outline"
                className="mt-5"
                onClick={clearFilters}
              >
                {t("states.clearFilters")}
              </Button>
            ) : null}
          </div>
        ) : null}

        {currentLoaded?.status === "success" &&
        currentLoaded.result.data.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground" role="status">
                {t("results.summary", {
                  total: currentLoaded.result.meta.total,
                })}
              </p>
              {currentLoaded.result.meta.totalPages > 1 ? (
                <p className="text-sm text-muted-foreground">
                  {t("results.page", {
                    page: currentLoaded.result.meta.page,
                    totalPages: currentLoaded.result.meta.totalPages,
                  })}
                </p>
              ) : null}
            </div>

            <div className="mt-4 grid gap-4">
              {currentLoaded.result.data.map((question) => (
                <QuestionCard key={question.id} question={question} />
              ))}
            </div>

            {currentLoaded.result.meta.totalPages > 1 ? (
              <nav
                aria-label={t("results.page", {
                  page: currentLoaded.result.meta.page,
                  totalPages: currentLoaded.result.meta.totalPages,
                })}
                className="mt-6 flex items-center justify-between gap-3"
              >
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    goToPage(currentLoaded.result.meta.page - 1)
                  }
                  disabled={!currentLoaded.result.meta.hasPreviousPage}
                >
                  <ChevronLeftIcon aria-hidden="true" className="size-4" />
                  {t("results.previous")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    goToPage(currentLoaded.result.meta.page + 1)
                  }
                  disabled={!currentLoaded.result.meta.hasNextPage}
                >
                  {t("results.next")}
                  <ChevronRightIcon aria-hidden="true" className="size-4" />
                </Button>
              </nav>
            ) : null}
          </>
        ) : null}
      </section>
    </div>
  );
}
