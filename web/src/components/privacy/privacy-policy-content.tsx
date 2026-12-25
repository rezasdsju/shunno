"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  CheckCircle2Icon,
  DatabaseIcon,
  FileLock2Icon,
  KeyRoundIcon,
  LockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  UserCheckIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PrivacyPolicyContent() {
  const t = useTranslations("Privacy");
  const locale = useLocale();

  const highlights = [
    { key: "noSelling", icon: ShieldCheckIcon },
    { key: "roleProtected", icon: UserCheckIcon },
    { key: "privateNotes", icon: FileLock2Icon },
  ] as const;

  const listSections = [
    {
      key: "collection",
      icon: DatabaseIcon,
      title: t("sections.collection.title"),
      intro: t("sections.collection.intro"),
      items: [
        t("sections.collection.items.account"),
        t("sections.collection.items.profile"),
        t("sections.collection.items.learning"),
        t("sections.collection.items.ai"),
        t("sections.collection.items.technical"),
      ],
    },
    {
      key: "usage",
      icon: CheckCircle2Icon,
      title: t("sections.usage.title"),
      intro: null,
      items: [
        t("sections.usage.items.auth"),
        t("sections.usage.items.personalize"),
        t("sections.usage.items.exams"),
        t("sections.usage.items.notes"),
        t("sections.usage.items.notifications"),
      ],
    },
    {
      key: "storage",
      icon: LockIcon,
      title: t("sections.storage.title"),
      intro: t("sections.storage.intro"),
      items: [
        t("sections.storage.items.mongodb"),
        t("sections.storage.items.supabase"),
        t("sections.storage.items.gemini"),
        t("sections.storage.items.imgbb"),
        t("sections.storage.items.googleOauth"),
      ],
    },
    {
      key: "security",
      icon: KeyRoundIcon,
      title: t("sections.security.title"),
      intro: null,
      items: [
        t("sections.security.items.bff"),
        t("sections.security.items.redaction"),
        t("sections.security.items.validation"),
        t("sections.security.items.files"),
        t("sections.security.items.rateLimit"),
      ],
    },
    {
      key: "controls",
      icon: UserCheckIcon,
      title: t("sections.controls.title"),
      intro: null,
      items: [
        t("sections.controls.items.profile"),
        t("sections.controls.items.notifications"),
        t("sections.controls.items.sessions"),
        t("sections.controls.items.limitations"),
      ],
    },
  ];

  return (
    <main
      className={cn(
        "mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 sm:py-16 lg:px-8",
        locale === "bn" && "font-bengali",
      )}
    >
      {/* Header */}
      <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-card px-6 py-10 shadow-sm sm:px-10 sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-primary/10 blur-3xl"
        />
        <div className="relative max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/50 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            <ShieldCheckIcon aria-hidden="true" className="size-3.5 text-primary" />
            {t("eyebrow")}
          </span>
          <h1 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("title")}
          </h1>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("description")}
          </p>
          <p className="text-xs font-medium text-muted-foreground">
            {t("lastUpdated")}
          </p>
        </div>
      </header>

      {/* Highlights */}
      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {highlights.map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.key}
              className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm"
            >
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <h2 className="mt-4 text-base font-semibold text-foreground">
                {t(`highlights.${item.key}.title`)}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {t(`highlights.${item.key}.description`)}
              </p>
            </article>
          );
        })}
      </section>

      {/* Policy Sections */}
      <div className="mt-10 space-y-6">
        {listSections.map((section) => {
          const Icon = section.icon;
          return (
            <section
              key={section.key}
              className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm sm:p-8"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon aria-hidden="true" className="size-4.5" />
                </span>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  {section.title}
                </h2>
              </div>

              {section.intro ? (
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {section.intro}
                </p>
              ) : null}

              <ul className="mt-4 space-y-3">
                {section.items.map((itemText, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                    />
                    <span>{itemText}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <section className="rounded-2xl border border-border/70 bg-muted/25 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-primary shadow-sm ring-1 ring-border/70">
              <RefreshCwIcon aria-hidden="true" className="size-4.5" />
            </span>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {t("sections.updates.title")}
            </h2>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {t("sections.updates.description")}
          </p>
        </section>
      </div>

      {/* Footer CTAs */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card p-6">
        <div className="flex flex-wrap gap-3">
          <Link
            href="/about"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            {t("cta.about")}
          </Link>
          <Link href="/" className={cn(buttonVariants({ size: "lg" }))}>
            {t("cta.home")}
          </Link>
        </div>
      </div>
    </main>
  );
}
