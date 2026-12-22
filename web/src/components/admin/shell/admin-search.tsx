"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  BookOpenIcon,
  ClipboardCheckIcon,
  CornerDownLeftIcon,
  FileQuestionIcon,
  LibraryBigIcon,
  SearchIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import {
  Dialog,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ADMIN_NAV_ITEMS,
  type AdminNavKey,
} from "@/config/admin-navigation";
import { localized } from "@/lib/admin/format";
import { searchText } from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

type ResultGroup = "pages" | "questions" | "exams" | "students" | "materials";

type SearchResult = {
  id: string;
  group: ResultGroup;
  label: string;
  sub: string;
  href: string;
};

const GROUP_ICONS: Record<ResultGroup, LucideIcon> = {
  pages: SearchIcon,
  questions: FileQuestionIcon,
  exams: ClipboardCheckIcon,
  students: UsersIcon,
  materials: LibraryBigIcon,
};

const NAV_ICONS: Partial<Record<AdminNavKey, LucideIcon>> = {
  questions: LibraryBigIcon,
  exams: ClipboardCheckIcon,
  students: UsersIcon,
  materials: BookOpenIcon,
};

const GROUP_ORDER: ResultGroup[] = [
  "pages",
  "questions",
  "exams",
  "students",
  "materials",
];

export function AdminSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Admin.search");
  const tShell = useTranslations("Admin.shell");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const router = useRouter();
  const { questions, exams, students, materials } = useAdminStore();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) {
      return [];
    }

    const groups: Record<ResultGroup, SearchResult[]> = {
      pages: [],
      questions: [],
      exams: [],
      students: [],
      materials: [],
    };

    for (const item of ADMIN_NAV_ITEMS) {
      const label = tShell(`nav.${item.key}`);
      const description = tShell(`navDescriptions.${item.key}`);
      if (searchText(label, description, item.href).includes(q)) {
        groups.pages.push({
          id: `page-${item.href}`,
          group: "pages",
          label,
          sub: description,
          href: item.href,
        });
      }
    }

    for (const question of questions) {
      if (
        searchText(
          question.code,
          question.prompt.en,
          question.prompt.bn,
          question.tags.join(" "),
        ).includes(q)
      ) {
        groups.questions.push({
          id: `question-${question.id}`,
          group: "questions",
          label: localized(question.prompt, locale),
          sub: `${question.code} · ${tEnums(`questionType.${question.type}`)}`,
          href: `/admin/questions/${question.id}`,
        });
      }
    }

    for (const exam of exams) {
      if (
        searchText(
          exam.title.en,
          exam.title.bn,
          exam.id,
          tEnums(`examType.${exam.type}`),
        ).includes(q)
      ) {
        groups.exams.push({
          id: `exam-${exam.id}`,
          group: "exams",
          label: localized(exam.title, locale),
          sub: `${tEnums(`examType.${exam.type}`)} · ${tEnums(`examStatus.${exam.status}`)}`,
          href: `/admin/exams/${exam.id}`,
        });
      }
    }

    for (const student of students) {
      if (searchText(student.name, student.email, student.id).includes(q)) {
        groups.students.push({
          id: `student-${student.id}`,
          group: "students",
          label: student.name,
          sub: `${student.email} · ${student.id}`,
          href: `/admin/students/${student.id}`,
        });
      }
    }

    for (const material of materials) {
      if (
        searchText(
          material.title.en,
          material.title.bn,
          material.fileName,
          material.tags.join(" "),
        ).includes(q)
      ) {
        groups.materials.push({
          id: `material-${material.id}`,
          group: "materials",
          label: localized(material.title, locale),
          sub: `${tEnums(`materialType.${material.type}`)} · ${material.fileName}`,
          href: `/admin/materials?preview=${material.id}`,
        });
      }
    }

    return GROUP_ORDER.flatMap((group) => groups[group].slice(0, group === "pages" ? 6 : 5));
  }, [exams, locale, materials, query, questions, students, tEnums, tShell]);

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

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
  };

  const selectResult = (result: SearchResult | undefined) => {
    if (!result) {
      return;
    }
    onOpenChange(false);
    router.push(result.href);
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
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(results.length - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectResult(results[activeIndex]);
    }
  };

  const hasQuery = query.trim().length > 0;
  const rows = useMemo(
    () =>
      results.map((result, index) => ({
        result,
        showHeader: index === 0 || results[index - 1].group !== result.group,
      })),
    [results],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup
        showCloseButton={false}
        className="top-[12vh] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 sm:top-[14vh]"
      >
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("description")}</DialogDescription>

        <div className="flex items-center gap-2.5 border-b border-border/70 px-4">
          <SearchIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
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

        <div ref={listRef} className="max-h-[min(26rem,55svh)] overflow-y-auto p-2 [scrollbar-width:thin]">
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
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <p className="text-sm font-medium">{t("noResults", { query: query.trim() })}</p>
              <p className="text-xs text-muted-foreground">{t("noResultsHint")}</p>
            </div>
          ) : (
            <div role="listbox" aria-label={t("title")}>
              {rows.map(({ result, showHeader }, index) => {
                const Icon = result.group === "pages"
                  ? NAV_ICONS[ADMIN_NAV_ITEMS.find((item) => item.href === result.href)?.key ?? "overview"] ?? GROUP_ICONS.pages
                  : GROUP_ICONS[result.group];
                const active = index === activeIndex;
                return (
                  <div key={result.id}>
                    {showHeader ? (
                      <p className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        {t(result.group)}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      data-search-index={index}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => selectResult(result)}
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
                          {result.label}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {result.sub}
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
