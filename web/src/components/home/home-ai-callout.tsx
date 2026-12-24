"use client";

import { useTranslations } from "next-intl";
import { ArrowRightIcon, MessageCircleQuestionIcon, SparklesIcon } from "lucide-react";
import { useShunnoAi } from "@/components/ai/shunno-ai-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./home-ai-callout.module.css";

const PROMPT_KEYS = ["explain", "quiz", "plan"] as const;

export function HomeAiCallout() {
  const t = useTranslations("Home.ai");
  const { openAi } = useShunnoAi();

  return (
    <section
      aria-labelledby="home-ai-heading"
      className="relative border-t border-border/60 bg-background py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={cn(
            "relative isolate overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/[0.12] via-background to-violet-500/[0.10] p-6 shadow-sm sm:p-8 lg:p-10",
            styles.aiCard,
          )}
        >
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute -top-28 -left-20 -z-10 size-72 rounded-full bg-primary/15 blur-3xl",
              styles.aiOrb,
            )}
          />
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute -right-20 -bottom-28 -z-10 size-72 rounded-full bg-violet-500/15 blur-3xl",
              styles.aiOrb,
              styles.aiOrbRight,
            )}
          />

          <div
            className={cn(
              "grid items-center gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]",
            )}
          >
            <div>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-primary uppercase",
                  styles.aiRise,
                )}
              >
                <SparklesIcon aria-hidden="true" className="size-3.5" />
                {t("eyebrow")}
              </span>
              <h2
                id="home-ai-heading"
                className={cn(
                  "mt-4 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl",
                  styles.aiRise,
                  styles.aiDelay1,
                )}
              >
                {t("title")}
              </h2>
              <p
                className={cn(
                  "mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base",
                  styles.aiRise,
                  styles.aiDelay2,
                )}
              >
                {t("description")}
              </p>

              <div
                className={cn(
                  "mt-5 flex flex-wrap gap-2",
                  styles.aiRise,
                  styles.aiDelay3,
                )}
              >
                {PROMPT_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => openAi(t(`prompts.${key}.prompt`))}
                    className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3.5 py-2 text-left text-xs font-medium text-muted-foreground shadow-xs backdrop-blur transition-all outline-none hover:-translate-y-0.5 hover:border-primary/30 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99]"
                  >
                    <MessageCircleQuestionIcon
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-primary transition-transform group-hover:scale-110 group-hover:-rotate-6"
                    />
                    {t(`prompts.${key}.label`)}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={cn(
                "flex flex-col items-stretch gap-3 sm:items-start lg:items-end",
                styles.aiRise,
                styles.aiDelay4,
              )}
            >
              <div className={cn("w-full sm:w-auto", styles.aiButtonWrap)}>
                <Button
                  type="button"
                  size="lg"
                  onClick={() => openAi()}
                  className={cn(
                    "group h-12 w-full gap-2 rounded-full bg-gradient-to-r from-primary via-primary to-violet-600 px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/30 active:scale-[0.99] sm:w-auto dark:to-violet-300",
                    styles.aiButton,
                  )}
                >
                  <SparklesIcon
                    aria-hidden="true"
                    className="relative z-10 size-4 ai-icon"
                  />
                  <span className="relative z-10">{t("open")}</span>
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="relative z-10 size-4 ai-arrow"
                  />
                </Button>
              </div>
              <p className="max-w-xs text-[11px] leading-relaxed text-muted-foreground lg:text-right">
                {t("note")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
