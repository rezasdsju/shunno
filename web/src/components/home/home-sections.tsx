"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  ArrowRightIcon,
  BookOpenIcon,
  ClipboardCheckIcon,
  LayoutDashboardIcon,
  LibraryBigIcon,
  SparklesIcon,
  TrendingUpIcon,
  UserPlusIcon,
} from "lucide-react";
import { HomeAiCallout } from "@/components/home/home-ai-callout";
import { buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { getDashboardRoute, isAdminRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

export function HomeSections() {
  const t = useTranslations("Home");
  const { data: session } = authClient.useSession();
  const user = session?.user ?? null;
  const userRole = (user as { role?: string | null } | null)?.role ?? null;
  const isAdmin = user ? isAdminRole(userRole) : false;
  const ctaSecondaryHref = user
    ? getDashboardRoute(userRole)
    : "/register";
  const ctaSecondaryLabel = user
    ? isAdmin
      ? t("cta.adminDashboard")
      : t("cta.studentDashboard")
    : t("cta.secondary");
  const CtaSecondaryIcon = user ? LayoutDashboardIcon : UserPlusIcon;

  const features = [
    {
      key: "questionBank",
      icon: LibraryBigIcon,
      title: t("features.items.questionBank.title"),
      description: t("features.items.questionBank.description"),
    },
    {
      key: "examinations",
      icon: ClipboardCheckIcon,
      title: t("features.items.examinations.title"),
      description: t("features.items.examinations.description"),
    },
    {
      key: "materials",
      icon: BookOpenIcon,
      title: t("features.items.materials.title"),
      description: t("features.items.materials.description"),
    },
    {
      key: "progress",
      icon: TrendingUpIcon,
      title: t("features.items.progress.title"),
      description: t("features.items.progress.description"),
    },
  ] as const;

  const steps = [
    {
      key: "step1",
      number: "01",
      title: t("howItWorks.steps.step1.title"),
      description: t("howItWorks.steps.step1.description"),
    },
    {
      key: "step2",
      number: "02",
      title: t("howItWorks.steps.step2.title"),
      description: t("howItWorks.steps.step2.description"),
    },
    {
      key: "step3",
      number: "03",
      title: t("howItWorks.steps.step3.title"),
      description: t("howItWorks.steps.step3.description"),
    },
  ] as const;

  return (
    <>
      <HomeAiCallout />

      <section
        aria-labelledby="features-heading"
        className="relative border-t border-border/60 bg-background py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              <SparklesIcon aria-hidden="true" className="size-3.5 text-primary" />
              {t("features.eyebrow")}
            </span>
            <h2
              id="features-heading"
              className="mt-4 text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              {t("features.title")}
            </h2>
            <p className="mt-4 text-pretty text-base leading-relaxed text-muted-foreground">
              {t("features.description")}
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.key}
                  className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-16 -right-16 size-32 rounded-full bg-primary/8 blur-2xl transition-opacity duration-300 group-hover:opacity-100 lg:opacity-0"
                  />
                  <span className="relative flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-105">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="relative mt-4 text-base font-semibold tracking-tight text-foreground">
                    {feature.title}
                  </h3>
                  <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="how-it-works-heading"
        className="relative isolate overflow-hidden border-t border-border/60 bg-muted/20 py-16 sm:py-20 lg:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute top-1/2 -left-32 h-80 w-80 -translate-y-1/2 rounded-full bg-primary/8 blur-3xl" />
          <div className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-violet-400/8 blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              {t("howItWorks.eyebrow")}
            </span>
            <h2
              id="how-it-works-heading"
              className="mt-4 text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              {t("howItWorks.title")}
            </h2>
            <p className="mt-4 text-pretty text-base leading-relaxed text-muted-foreground">
              {t("howItWorks.description")}
            </p>
          </div>

          <ol className="relative mt-12 grid gap-5 md:grid-cols-3">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-10 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-border via-primary/40 to-border md:block"
            />
            {steps.map((step) => (
              <li
                key={step.key}
                className="relative flex flex-col rounded-2xl border border-border/70 bg-background/85 p-6 shadow-sm backdrop-blur-sm"
              >
                <span className="relative z-10 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-violet-600 font-mono text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25">
                  {step.number}
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        aria-labelledby="home-cta-heading"
        className="border-t border-border/60 bg-background py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative isolate overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-violet-500/10 px-6 py-10 shadow-sm sm:px-10 sm:py-12 lg:px-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-primary/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 -z-10 size-72 rounded-full bg-violet-500/15 blur-3xl"
            />
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                  <SparklesIcon aria-hidden="true" className="size-3.5" />
                  {t("cta.eyebrow")}
                </span>
                <h2
                  id="home-cta-heading"
                  className="mt-3 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-4xl"
                >
                  {t("cta.title")}
                </h2>
                <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {t("cta.description")}
                </p>
              </div>

              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col xl:flex-row">
                <Link
                  href="/question-bank"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-12 rounded-full px-6 text-sm font-semibold shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25",
                  )}
                >
                  {t("cta.primary")}
                  <ArrowRightIcon aria-hidden="true" className="size-4" />
                </Link>
                <Link
                  href={ctaSecondaryHref}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-12 rounded-full border-border/80 bg-background/70 px-6 text-sm font-semibold backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/30",
                  )}
                >
                  <CtaSecondaryIcon
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />
                  {ctaSecondaryLabel}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
