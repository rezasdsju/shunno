"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  BellIcon,
  BookOpenIcon,
  ClipboardCheckIcon,
  CornerDownLeftIcon,
  FileQuestionIcon,
  FolderTreeIcon,
  HouseIcon,
  LibraryBigIcon,
  PenLineIcon,
  RefreshCwIcon,
  SearchIcon,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { ALL_STUDENT_NAV } from "@/config/student-navigation";
import { searchStudentDashboard } from "@/lib/dashboard-api";
import type { StudentSearchResult } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type ResultGroup =
  | "pages"
  | "questions"
  | "subjects"
  | "chapters"
  | "exams"
  | "notifications";

type SearchEntry = {
  id: string;
  group: ResultGroup;
  label: string;
  sub: string;
  href: string;
  icon: LucideIcon;
};

const GROUP_ICONS: Record<ResultGroup, LucideIcon> = {
  pages: SearchIcon,
  questions: FileQuestionIcon,
  subjects: BookOpenIcon,
  chapters: FolderTreeIcon,
  exams: ClipboardCheckIcon,
  notifications: BellIcon,
};

const GROUP_ORDER: ResultGroup[] = [
  "pages",
  "questions",
  "subjects",
  "chapters",
  "exams",
  "notifications",
];

type SearchStatus = "idle" | "loading" | "ready" | "error";

const DEBOUNCE_MS = 220;

function matches(value: string, needle: string): boolean {
  return value.toLocaleLowerCase().includes(needle);
}

function localizedText(
  text: { en: string; bn: string },
  locale: string,
): string {
  const primary = locale === "bn" ? text.bn : text.en;
  return primary || text.en || text.bn;
}

function formatDate(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function StudentSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Student.search");
  const tNav = useTranslations("Student.nav");
  const tBaseNav = useTranslations("Navigation.items");
  const locale = useLocale();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<StudentSearchResult | null>(null);
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [retryKey, setRetryKey] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const requestRef = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmedQuery = query.trim();

  useEffect(() => {
    if (!open) {
      return;
    }
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (!open || !trimmedQuery) {
      timer = setTimeout(() => {
        if (!cancelled) {
          setResult(null);
          setStatus("idle");
        }
      }, 0);
      return () => {
        cancelled = true;
        if (timer) clearTimeout(timer);
      };
    }

    timer = setTimeout(() => {
      if (cancelled) {
        return;
      }
      setStatus("loading");
      searchStudentDashboard(trimmedQuery)
        .then((response) => {
          if (cancelled || requestRef.current !== requestId) {
            return;
          }
          setResult(response);
          setStatus("ready");
        })
        .catch(() => {
          if (cancelled || requestRef.current !== requestId) {
            return;
          }
          setResult(null);
          setStatus("error");
        });
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [open, retryKey, trimmedQuery]);

  const results = useMemo<SearchEntry[]>(() => {
    const needle = trimmedQuery.toLocaleLowerCase();
    if (!needle) {
      return [];
    }

    const groups: Record<ResultGroup, SearchEntry[]> = {
      pages: [],
      questions: [],
      subjects: [],
      chapters: [],
      exams: [],
      notifications: [],
    };

    const publicPages: Array<{
      id: string;
      href: string;
      label: string;
      icon: LucideIcon;
    }> = [
      {
        id: "page-site-home",
        href: "/",
        label: tBaseNav("home"),
        icon: HouseIcon,
      },
      {
        id: "page-question-bank",
        href: "/question-bank",
        label: tBaseNav("questionBank"),
        icon: LibraryBigIcon,
      },
      {
        id: "page-examinations",
        href: "/examinations",
        label: tBaseNav("examinations"),
        icon: ClipboardCheckIcon,
      },
      {
        id: "page-practice",
        href: "/practice",
        label: tBaseNav("practice"),
        icon: PenLineIcon,
      },
    ];

    for (const page of publicPages) {
      if (
        matches(page.label, needle) ||
        matches(page.href, needle)
      ) {
        groups.pages.push({
          id: page.id,
          group: "pages",
          label: page.label,
          sub: page.href,
          href: page.href,
          icon: page.icon,
        });
      }
    }

    for (const item of ALL_STUDENT_NAV) {
      const label = tNav(item.labelKey);
      if (matches(label, needle) || matches(item.href, needle)) {
        groups.pages.push({
          id: `page-${item.href}`,
          group: "pages",
          label,
          sub: item.href,
          href: item.href,
          icon: item.icon,
        });
      }
    }

    if (result) {
      for (const question of result.data.questions) {
        groups.questions.push({
          id: `question-${question.id}`,
          group: "questions",
          label: question.question,
          sub: [question.subjectName, question.chapterName]
            .filter(Boolean)
            .join(" · "),
          href: `/question-bank?subjectId=${encodeURIComponent(question.subjectId)}${
            question.chapterId
              ? `&chapterId=${encodeURIComponent(question.chapterId)}`
              : ""
          }`,
          icon: GROUP_ICONS.questions,
        });
      }

      for (const subject of result.data.subjects) {
        groups.subjects.push({
          id: `subject-${subject.id}`,
          group: "subjects",
          label: subject.name,
          sub: `${subject.className} · ${t("questionCount", {
            count: subject.questionCount,
          })}`,
          href: `/question-bank?subjectId=${encodeURIComponent(subject.id)}`,
          icon: GROUP_ICONS.subjects,
        });
      }

      for (const chapter of result.data.chapters) {
        groups.chapters.push({
          id: `chapter-${chapter.id}`,
          group: "chapters",
          label: chapter.name,
          sub: `${chapter.subjectName} · ${t("questionCount", {
            count: chapter.questionCount,
          })}`,
          href: `/question-bank?subjectId=${encodeURIComponent(
            chapter.subjectId,
          )}&chapterId=${encodeURIComponent(chapter.id)}`,
          icon: GROUP_ICONS.chapters,
        });
      }

      for (const exam of result.data.exams) {
        groups.exams.push({
          id: `exam-${exam.sessionId}`,
          group: "exams",
          label: exam.subjectName ?? t("examFallback"),
          sub: `${exam.score}/${exam.totalMarks} · ${exam.percent}% · ${formatDate(
            exam.submittedAt,
            locale,
          )}`,
          href: "/dashboard/student",
          icon: GROUP_ICONS.exams,
        });
      }

      for (const notification of result.data.notifications) {
        groups.notifications.push({
          id: `notification-${notification.id}`,
          group: "notifications",
          label: localizedText(notification.title, locale),
          sub: localizedText(notification.body, locale),
          href: notification.href ?? "/dashboard/student/notifications",
          icon: GROUP_ICONS.notifications,
        });
      }
    }

    return GROUP_ORDER.flatMap((group) =>
      groups[group].slice(0, group === "pages" ? 8 : 5),
    );
  }, [locale, result, t, tBaseNav, tNav, trimmedQuery]);

  useEffect(() => {
    const container = listRef.current;
    if (!container) {
      return;
    }
    const active = container.querySelector<HTMLElement>(
      `[data-search-index="${activeIndex}"]`,
    );
    active?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, results]);

  const effectiveActiveIndex =
    results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;
  const hasQuery = trimmedQuery.length > 0;

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
  };

  const selectResult = (entry: SearchEntry | undefined) => {
    if (!entry) {
      return;
    }
    onOpenChange(false);
    router.push(entry.href);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) {
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(
        (index) => (index - 1 + results.length) % results.length,
      );
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(results.length - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectResult(results[effectiveActiveIndex]);
    }
  };

  const rows = useMemo(
    () =>
      results.map((entry, index) => ({
        entry,
        showHeader:
          index === 0 || results[index - 1]?.group !== entry.group,
      })),
    [results],
  );

  const showLoading = hasQuery && status === "loading";
  const showError = hasQuery && status === "error";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup
        showCloseButton={false}
        className="top-[12vh] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 sm:top-[14vh]"
      >
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">
          {t("description")}
        </DialogDescription>

        <div className="flex items-center gap-2.5 border-b border-border/70 px-4">
          <SearchIcon
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t("placeholder")}
            aria-label={t("title")}
            autoComplete="off"
            spellCheck={false}
            className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="shrink-0 rounded-md border border-border/70 bg-muted/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Esc
          </button>
        </div>

        <div
          ref={listRef}
          className="max-h-[min(26rem,55svh)] overflow-y-auto p-2 [scrollbar-width:thin]"
        >
          {!hasQuery ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <SearchIcon aria-hidden="true" className="size-5" />
              </span>
              <p className="text-sm font-medium">{t("emptyTitle")}</p>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                {t("emptyHint")}
              </p>
            </div>
          ) : showError ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <p className="text-sm font-medium">{t("error")}</p>
              <p className="text-xs text-muted-foreground">
                {t("errorHint")}
              </p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="mt-1 gap-1.5"
                onClick={() => setRetryKey((key) => key + 1)}
              >
                <RefreshCwIcon aria-hidden="true" className="size-3.5" />
                {t("retry")}
              </Button>
            </div>
          ) : showLoading && results.length === 0 ? (
            <div className="space-y-2 p-2">
              <p className="px-2.5 pt-1 pb-0.5 text-[11px] text-muted-foreground">
                {t("loading")}
              </p>
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="h-12 animate-pulse rounded-xl bg-muted"
                />
              ))}
            </div>
          ) : results.length === 0 && status === "ready" ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <p className="text-sm font-medium">
                {t("noResults", { query: trimmedQuery })}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("noResultsHint")}
              </p>
            </div>
          ) : (
            <div role="listbox" aria-label={t("title")}>
              {rows.map(({ entry, showHeader }, index) => {
                const Icon = entry.icon ?? GROUP_ICONS[entry.group];
                const active = index === effectiveActiveIndex;
                return (
                  <div key={entry.id}>
                    {showHeader ? (
                      <p className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        {t(entry.group)}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      data-search-index={index}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => selectResult(entry)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left outline-none transition-colors",
                        active ? "bg-primary/10" : "hover:bg-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
                          active
                            ? "bg-primary/15 text-primary"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {entry.label}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {entry.sub}
                        </span>
                      </span>
                      {active ? (
                        <CornerDownLeftIcon
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-muted-foreground"
                        />
                      ) : null}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/70 bg-muted/30 px-4 py-2.5 text-[11px] text-muted-foreground">
          <span>{t("hint")}</span>
          {hasQuery && results.length > 0 ? (
            <span className="shrink-0 tabular-nums">
              {t("resultsCount", { count: results.length })}
            </span>
          ) : null}
        </div>
      </DialogPopup>
    </Dialog>
  );
}
