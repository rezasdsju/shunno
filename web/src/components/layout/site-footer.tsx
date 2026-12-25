"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  ArrowUpRightIcon,
  BookOpenIcon,
  ClipboardCheckIcon,
  SparklesIcon,
} from "lucide-react";
import { useShunnoAi } from "@/components/ai/shunno-ai-provider";
import { BrandLogo } from "@/components/shared/brand-logo";

const EXPLORE_LINKS = [
  { href: "/", key: "home" },
  { href: "/question-bank", key: "questionBank" },
  { href: "/examinations", key: "examinations" },
  { href: "/practice", key: "practice" },
  { href: "/notes", key: "notes" },
] as const;

const COMPANY_LINKS = [
  { href: "/about", key: "about" },
  { href: "/privacy-policy", key: "privacy" },
] as const;

const ACCOUNT_LINKS = [
  { href: "/login", key: "login" },
  { href: "/register", key: "register" },
] as const;

export function SiteFooter() {
  const t = useTranslations("Footer");
  const { openAi } = useShunnoAi();

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-border/60 bg-muted/20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-primary/8 blur-3xl dark:bg-primary/10"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="max-w-sm">
            <BrandLogo />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {t("description")}
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground">
              <BookOpenIcon aria-hidden="true" className="size-3.5 text-primary" />
              <span>{t("note")}</span>
            </div>
          </div>

          <nav aria-label={t("columns.explore.title")}>
            <h2 className="text-xs font-semibold tracking-[0.16em] text-foreground uppercase">
              {t("columns.explore.title")}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {EXPLORE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t(`columns.explore.${item.key}`)}
                    <ArrowUpRightIcon
                      aria-hidden="true"
                      className="size-3 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-60"
                    />
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => openAi()}
                  className="group inline-flex cursor-pointer items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <SparklesIcon
                    aria-hidden="true"
                    className="size-3.5 text-primary"
                  />
                  {t("columns.explore.ai")}
                </button>
              </li>
            </ul>
          </nav>

          <nav aria-label={t("columns.company.title")}>
            <h2 className="text-xs font-semibold tracking-[0.16em] text-foreground uppercase">
              {t("columns.company.title")}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {COMPANY_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t(`columns.company.${item.key}`)}
                    <ArrowUpRightIcon
                      aria-hidden="true"
                      className="size-3 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-60"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t("columns.account.title")}>
            <h2 className="text-xs font-semibold tracking-[0.16em] text-foreground uppercase">
              {t("columns.account.title")}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {ACCOUNT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t(`columns.account.${item.key}`)}
                    <ArrowUpRightIcon
                      aria-hidden="true"
                      className="size-3 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-60"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/examinations"
              className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border/70 bg-background/70 px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md"
            >
              <ClipboardCheckIcon
                aria-hidden="true"
                className="size-4 text-primary"
              />
              {t("columns.explore.examinations")}
            </Link>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border/60 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>{t("rights")}</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/about"
              className="transition-colors hover:text-foreground"
            >
              {t("columns.company.about")}
            </Link>
            <Link
              href="/privacy-policy"
              className="transition-colors hover:text-foreground"
            >
              {t("columns.company.privacy")}
            </Link>
            <p className="font-medium tracking-wide">{t("note")}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
