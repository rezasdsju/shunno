"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRightIcon,
  LayoutDashboardIcon,
  SparklesIcon,
  UserPlusIcon,
} from "lucide-react";
import { HeroVisual } from "@/components/home/hero-visual";
import { buttonVariants } from "@/components/ui/button";
import { HERO_ROUTES } from "@/config/hero";
import { authClient } from "@/lib/auth-client";
import { getDashboardRoute, isAdminRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import styles from "./hero-section.module.css";

export function HeroSection() {
  const t = useTranslations("Hero");
  const language = useLocale();
  const isBangla = language === "bn";
  const { data: session } = authClient.useSession();
  const user = session?.user ?? null;
  const userRole = (user as { role?: string | null } | null)?.role ?? null;
  const isAdmin = user ? isAdminRole(userRole) : false;
  const secondaryHref = user
    ? getDashboardRoute(userRole)
    : HERO_ROUTES.secondaryCta;
  const secondaryLabel = user
    ? isAdmin
      ? t("adminDashboard")
      : t("studentDashboard")
    : t("secondaryCta");
  const SecondaryIcon = user ? LayoutDashboardIcon : UserPlusIcon;
  const headlineLines = [
    t("headline.line1"),
    t("headline.line2"),
    t("headline.line3"),
  ];

  return (
    <section
      aria-labelledby="hero-heading"
      lang={language}
      className={cn("relative isolate overflow-hidden", isBangla && "font-bengali")}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className={styles.grid} />
        <div className="absolute -top-40 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl sm:h-[42rem] sm:w-[42rem] dark:bg-primary/15" />
        <div className="absolute top-1/4 -right-32 h-96 w-96 rounded-full bg-sky-400/10 blur-3xl dark:bg-sky-500/10" />
        <div className="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-violet-400/10 blur-3xl dark:bg-violet-500/10" />
      </div>

      <div className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-7xl items-center gap-10 px-4 pt-10 pb-14 sm:px-6 sm:pt-14 sm:pb-20 lg:min-h-[calc(100svh-5.5rem)] lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-8 lg:px-8 lg:pt-16 lg:pb-24">
        <div className="relative z-10 flex max-w-2xl flex-col items-start">
          <div
            className={cn(
              styles.enter,
              styles.badge,
              "inline-flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-2xl border border-border/70 bg-background/60 px-3 py-2 shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset] backdrop-blur-md dark:bg-background/40 dark:shadow-none",
            )}
          >
            <span
              className={cn(
                styles.eyebrowText,
                "inline-flex items-center gap-1.5 font-sans text-[10px] font-semibold tracking-[0.2em] uppercase",
              )}
            >
              <SparklesIcon
                aria-hidden="true"
                className={cn(styles.eyebrowIcon, "size-3.5")}
              />
              SHUNNO
            </span>
            <span
              aria-hidden="true"
              className="hidden h-3.5 w-px bg-border sm:block"
            />
            <span
              className={cn(
                styles.tagline,
                "text-[12px] leading-snug font-medium sm:text-[13px]",
              )}
            >
              {t("tagline")}
            </span>
          </div>

          <h1
            id="hero-heading"
            className={cn(
              styles.enter,
              styles.enterDelay1,
              "mt-6 text-balance text-foreground sm:mt-7",
              isBangla
                ? "font-bengali text-[clamp(2.05rem,4.8vw,4rem)] leading-[1.32] tracking-[-0.01em]"
                : "font-sans text-[clamp(2.65rem,5.9vw,4.7rem)] leading-[0.98] tracking-[-0.045em]",
            )}
          >
            {headlineLines.map((line, index) => (
              <span
                key={line}
                className={cn(
                  "block",
                  index === headlineLines.length - 1 &&
                    cn(styles.headlineHighlight, "pb-1"),
                )}
              >
                {line}
              </span>
            ))}
          </h1>

          <p
            className={cn(
              styles.description,
              "mt-5 max-w-xl text-[15px] sm:mt-6 sm:text-lg",
              isBangla ? "leading-[1.85]" : "leading-relaxed",
            )}
          >
            {t("description")}
          </p>

          <div
            className={cn(
              styles.enter,
              styles.enterDelay3,
              "mt-8 flex w-full flex-col gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:items-center",
            )}
          >
            <div className={cn(styles.ctaGlow, "relative w-full sm:w-auto")}>
              <Link
                href={HERO_ROUTES.primaryCta}
                className={cn(
                  buttonVariants({
                    size: "lg",
                    className:
                      "relative h-12 w-full gap-2 overflow-hidden rounded-full px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/30 sm:w-auto",
                  }),
                  styles.primaryCta,
                )}
              >
                <span className="relative z-10">{t("primaryCta")}</span>
                <ArrowRightIcon
                  aria-hidden="true"
                  className={cn(styles.primaryArrow, "relative z-10 size-4")}
                />
              </Link>
            </div>
            <Link
              href={secondaryHref}
              className={cn(
                buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className:
                    "relative h-12 w-full gap-2 overflow-hidden rounded-full border-border/80 bg-background/60 px-6 text-sm font-semibold text-foreground shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-background hover:text-foreground dark:border-border/80 dark:bg-background/50 dark:text-foreground dark:hover:bg-muted/70 sm:w-auto",
                }),
                styles.secondaryCta,
              )}
            >
              <SecondaryIcon
                aria-hidden="true"
                className={cn(
                  styles.secondaryIcon,
                  "relative z-10 size-4 text-primary",
                )}
              />
              <span className="relative z-10">{secondaryLabel}</span>
            </Link>
          </div>
        </div>

        <div
          className={cn(
            styles.enterVisual,
            "relative z-0 flex items-center justify-center",
          )}
        >
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}
