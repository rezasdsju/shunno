"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CircleAlertIcon,
  GraduationCapIcon,
  ListChecksIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  SparklesIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { fetchInstantExamSuggestions } from "@/lib/api/client";
import { fetchProfile } from "@/lib/dashboard-api";
import type { InstantExamSuggestions } from "@/lib/api/types";
import { getProfileRoute } from "@/lib/roles";
import { cn } from "@/lib/utils";

const SUGGESTION_LIMIT = 6;

export function HomeExamSuggestions() {
  const t = useTranslations("Home.examSuggestions");
  const tProfile = useTranslations("Profile");
  const { data: session, isPending } = authClient.useSession();
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [data, setData] = useState<InstantExamSuggestions | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (isPending) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      let classId: string | undefined;
      const user = session?.user;

      if (user) {
        try {
          const profile = await fetchProfile();
          if (profile.classId) {
            classId = profile.classId;
          }
        } catch {
          // Fall back to general question-bank suggestions.
        }
      }

      if (cancelled) {
        return;
      }

      try {
        const result = await fetchInstantExamSuggestions(
          classId
            ? { classId, limit: SUGGESTION_LIMIT }
            : { limit: SUGGESTION_LIMIT },
          { signal: controller.signal },
        );
        if (cancelled) {
          return;
        }
        setData(result);
        setStatus("ready");
      } catch {
        if (cancelled || controller.signal.aborted) {
          return;
        }
        setStatus("error");
      }
    }

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isPending, reloadKey, session?.user]);

  const suggestions = data?.suggestions ?? [];
  const matchedClass = data?.matchedClass ?? false;
  const className = suggestions[0]?.className;
  const userRole = (session?.user as { role?: string | null } | undefined)
    ?.role;
  const profileRoute = getProfileRoute(userRole);

  return (
    <section
      aria-labelledby="home-exam-suggestions-heading"
      className="relative border-b border-border/60 bg-muted/20 py-12 sm:py-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-0 overflow-hidden"
      >
        <div className="absolute top-0 left-1/4 size-72 rounded-full bg-primary/[0.06] blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
              <SparklesIcon aria-hidden="true" className="size-3.5" />
              {t("eyebrow")}
            </span>
            <h2
              id="home-exam-suggestions-heading"
              className="mt-3 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              {matchedClass ? t("title") : t("titleFallback")}
            </h2>
            <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
              {matchedClass ? t("description") : t("descriptionFallback")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {matchedClass && className ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                  <GraduationCapIcon aria-hidden="true" className="size-3" />
                  {t("matched", { className })}
                </span>
              ) : null}
              {data && data.requestedClassId && !matchedClass && suggestions.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                  {t("usingFallback")}
                </span>
              ) : null}
              {!data?.requestedClassId && status === "ready" ? (
                <span className="inline-flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
                  {t("setClassHint")}
                  <Link
                    href={session?.user ? profileRoute : "/login"}
                    className="font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    {session?.user ? tProfile("menuLabel") : tProfile("roles.student")}
                  </Link>
                </span>
              ) : null}
            </div>
          </div>

          <Link
            href="/examinations?mode=subject"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "w-fit shrink-0 gap-2 rounded-full",
            )}
          >
            <ListChecksIcon aria-hidden="true" className="size-3.5 text-primary" />
            {t("custom")}
          </Link>
        </div>

        <div className="mt-8">
          {status === "loading" || isPending ? (
            <div
              role="status"
              className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/80 bg-background/60 p-6 text-center"
            >
              <LoaderCircleIcon
                aria-hidden="true"
                className="size-6 animate-spin text-primary"
              />
              <p className="text-sm text-muted-foreground">{t("loading")}</p>
            </div>
          ) : status === "error" ? (
            <div
              role="alert"
              className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/25 bg-destructive/[0.04] p-6 text-center"
            >
              <span className="flex size-11 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                <CircleAlertIcon aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h3 className="text-base font-semibold">{t("errorTitle")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("errorDescription")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStatus("loading");
                  setReloadKey((current) => current + 1);
                }}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "gap-1.5 rounded-full",
                )}
              >
                <RefreshCwIcon aria-hidden="true" className="size-3.5" />
                {t("retry")}
              </button>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/80 bg-background/60 p-6 text-center">
              <span className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-2xl">
                <BookOpenIcon aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h3 className="text-base font-semibold">{t("emptyTitle")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("emptyDescription")}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {suggestions.map((suggestion) => {
                const href =
                  `/examinations?mode=chapters&subject=${encodeURIComponent(suggestion.subjectId)}` +
                  `&chapters=${encodeURIComponent(suggestion.chapterId)}` +
                  `&count=${suggestion.recommendedCount}`;
                return (
                  <Card
                    key={suggestion.chapterId}
                    className="group gap-0 border-border/70 bg-card/80 py-0 shadow-xs backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                  >
                    <CardContent className="flex h-full flex-col gap-4 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
                            {suggestion.subjectName}
                          </p>
                          <h3 className="mt-1 line-clamp-2 text-base font-semibold tracking-tight text-foreground">
                            {suggestion.chapterName}
                          </h3>
                        </div>
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-violet-500/15 text-primary">
                          <BookOpenIcon aria-hidden="true" className="size-4" />
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background/70 px-2.5 py-1 font-medium text-muted-foreground">
                          <ListChecksIcon aria-hidden="true" className="size-3" />
                          {t("questions", { count: suggestion.questionCount })}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">
                          {t("recommended", { count: suggestion.recommendedCount })}
                        </span>
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <GraduationCapIcon aria-hidden="true" className="size-3" />
                          {matchedClass
                            ? t("forClass", { className: suggestion.className })
                            : suggestion.className}
                        </span>
                        <Link
                          href={href}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {t("start")}
                          <ArrowRightIcon
                            aria-hidden="true"
                            className="size-3.5 transition-transform group-hover:translate-x-0.5"
                          />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
