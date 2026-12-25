"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRightIcon,
  BookOpenIcon,
  ClipboardCheckIcon,
  CompassIcon,
  DatabaseIcon,
  FileTextIcon,
  InfoIcon,
  LanguagesIcon,
  LayoutDashboardIcon,
  LibraryBigIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TargetIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AboutContent() {
  const t = useTranslations("About");
  const locale = useLocale();

  const offerings = [
    {
      key: "questionBank",
      href: "/question-bank",
      icon: LibraryBigIcon,
    },
    {
      key: "practice",
      href: "/practice",
      icon: BookOpenIcon,
    },
    {
      key: "examinations",
      href: "/examinations",
      icon: ClipboardCheckIcon,
    },
    {
      key: "notes",
      href: "/notes",
      icon: FileTextIcon,
    },
    {
      key: "ai",
      href: null,
      icon: SparklesIcon,
    },
    {
      key: "dashboards",
      href: null,
      icon: LayoutDashboardIcon,
    },
  ] as const;

  const principles = [
    { key: "realData", icon: DatabaseIcon },
    { key: "fairScoring", icon: ShieldCheckIcon },
    { key: "bilingual", icon: LanguagesIcon },
  ] as const;

  return (
    <main
      className={cn(
        "mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 sm:py-16 lg:px-8",
        locale === "bn" && "font-bengali",
      )}
    >
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-card px-6 py-12 shadow-sm sm:px-10 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-violet-500/10 blur-3xl"
        />

        <div className="relative max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/50 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            <SparklesIcon aria-hidden="true" className="size-3.5 text-primary" />
            {t("eyebrow")}
          </span>
          <h1 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("title")}
          </h1>
          <p className="text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t("description")}
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="mt-10 grid gap-5 md:grid-cols-2">
        <article className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm sm:p-8">
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <TargetIcon aria-hidden="true" className="size-5" />
          </span>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
            {t("mission.title")}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("mission.description")}
          </p>
        </article>

        <article className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm sm:p-8">
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CompassIcon aria-hidden="true" className="size-5" />
          </span>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
            {t("vision.title")}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("vision.description")}
          </p>
        </article>
      </section>

      {/* Core Offerings */}
      <section className="mt-16 space-y-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            {t("offerings.eyebrow")}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t("offerings.title")}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("offerings.description")}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offerings.map((item) => {
            const Icon = item.icon;
            const content = (
              <>
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-foreground">
                  {t(`offerings.items.${item.key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t(`offerings.items.${item.key}.description`)}
                </p>
              </>
            );

            if (item.href) {
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className="group block rounded-2xl border border-border/70 bg-card p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md"
                >
                  {content}
                </Link>
              );
            }

            return (
              <article
                key={item.key}
                className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm"
              >
                {content}
              </article>
            );
          })}
        </div>
      </section>

      {/* Engineering Principles */}
      <section className="mt-16 space-y-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            {t("principles.eyebrow")}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t("principles.title")}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {principles.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.key}
                className="rounded-2xl border border-border/70 bg-muted/25 p-6"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-background text-primary shadow-sm ring-1 ring-border/70">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                  {t(`principles.items.${item.key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t(`principles.items.${item.key}.description`)}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Honest Platform Status */}
      <section className="mt-12 rounded-2xl border border-border/70 bg-muted/30 p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <InfoIcon aria-hidden="true" className="size-5" />
          </span>
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-foreground">
              {t("statusNote.title")}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("statusNote.description")}
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mt-12 flex flex-col items-start justify-between gap-6 rounded-3xl border border-border/70 bg-card p-6 shadow-sm sm:flex-row sm:items-center sm:p-10">
        <div className="max-w-xl space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            {t("cta.title")}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("cta.description")}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/question-bank"
            className={cn(buttonVariants({ size: "lg" }), "gap-2")}
          >
            {t("cta.primary")}
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href="/privacy-policy"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            {t("cta.secondary")}
          </Link>
        </div>
      </section>
    </main>
  );
}
