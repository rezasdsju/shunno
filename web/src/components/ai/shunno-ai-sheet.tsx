"use client";

import {
  useEffect,
  useRef,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowUpIcon,
  CircleAlertIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react";
import { useShunnoAi } from "@/components/ai/shunno-ai-provider";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const SUGGESTION_KEYS = ["explain", "quiz", "prep", "bangla"] as const;

export function ShunnoAiSheet() {
  const t = useTranslations("Ai");
  const language = useLocale();
  const {
    open,
    setOpen,
    messages,
    input,
    setInput,
    isLoading,
    error,
    submit,
    retry,
    reset,
  } = useShunnoAi();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [messages, isLoading, error]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        showCloseButton={false}
        lang={language}
        className={cn(
          "flex h-svh w-full max-w-full flex-col gap-0 border-l border-border/70 bg-background p-0 shadow-2xl sm:max-w-[30rem]",
          language === "bn" && "font-bengali",
        )}
      >
        <SheetHeader className="relative shrink-0 overflow-hidden border-b border-border/60 bg-gradient-to-br from-primary/10 via-background to-violet-500/10 p-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-16 size-56 rounded-full bg-primary/15 blur-3xl"
          />
          <div className="relative flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-violet-500 text-primary-foreground shadow-lg shadow-primary/25">
              <SparklesIcon aria-hidden="true" className="size-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="text-[15px] font-semibold tracking-tight">
                  {t("title")}
                </SheetTitle>
                <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-primary uppercase">
                  {t("badge")}
                </span>
              </div>
              <SheetDescription className="mt-1 text-xs leading-relaxed">
                {t("description")}
              </SheetDescription>
            </div>
            <SheetClose
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 rounded-full text-muted-foreground"
                  aria-label={t("close")}
                />
              }
            >
              <XIcon aria-hidden="true" />
            </SheetClose>
          </div>
          {messages.length > 0 ? (
            <div className="relative mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">
                {t("messageCount", { count: messages.length })}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="gap-1.5 rounded-full text-muted-foreground"
                onClick={reset}
                disabled={isLoading}
              >
                <RotateCcwIcon aria-hidden="true" className="size-3" />
                {t("newChat")}
              </Button>
            </div>
          ) : null}
        </SheetHeader>

        <div
          ref={scrollRef}
          role="log"
          aria-live="polite"
          aria-label={t("conversation")}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-5"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-center gap-5 py-4">
              <div className="text-center">
                <span className="mx-auto flex size-14 items-center justify-center rounded-3xl bg-gradient-to-br from-primary/15 via-primary/10 to-violet-500/15 text-primary ring-1 ring-primary/15">
                  <SparklesIcon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                  {t("welcomeTitle")}
                </h3>
                <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-muted-foreground">
                  {t("welcomeDescription")}
                </p>
              </div>

              <div className="space-y-2">
                <p className="px-1 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  {t("suggestions.title")}
                </p>
                <div className="grid gap-2">
                  {SUGGESTION_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      disabled={isLoading}
                      onClick={() =>
                        void submit(t(`suggestions.items.${key}.prompt`))
                      }
                      className="group flex w-full items-start gap-3 rounded-2xl border border-border/70 bg-card/80 p-3 text-left shadow-xs transition-all outline-none hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60"
                    >
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-105">
                        <SparklesIcon aria-hidden="true" className="size-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-foreground">
                          {t(`suggestions.items.${key}.label`)}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                          {t(`suggestions.items.${key}.prompt`)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs",
                    message.role === "user"
                      ? "rounded-br-md bg-primary text-primary-foreground"
                      : "rounded-bl-md border border-border/70 bg-card text-card-foreground",
                  )}
                >
                  {message.role === "assistant" ? (
                    <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.12em] text-primary uppercase">
                      <SparklesIcon aria-hidden="true" className="size-3" />
                      {t("assistantLabel")}
                    </div>
                  ) : null}
                  <p className="break-words whitespace-pre-wrap">
                    {message.content}
                  </p>
                  {message.fallbackUsed ? (
                    <p className="mt-2 text-[10px] text-muted-foreground">
                      {t("fallbackNote")}
                    </p>
                  ) : null}
                </div>
              </div>
            ))
          )}

          {isLoading ? (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-md border border-border/70 bg-card px-3.5 py-3 shadow-xs">
                <span className="sr-only">{t("thinking")}</span>
                <span
                  aria-hidden="true"
                  className="flex items-center gap-1.5"
                >
                  <span className="size-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.2s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.1s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-primary/70" />
                  <span className="ml-1 text-[11px] font-medium text-muted-foreground">
                    {t("thinking")}
                  </span>
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <SheetFooter className="shrink-0 gap-2.5 border-t border-border/60 bg-muted/20 p-3 sm:p-4">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <CircleAlertIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <p className="min-w-0 flex-1 leading-relaxed">{error}</p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="shrink-0 gap-1"
                disabled={!input.trim() || isLoading}
                onClick={() => void retry()}
              >
                <RefreshCwIcon aria-hidden="true" className="size-3" />
                {t("retry")}
              </Button>
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-border/70 bg-background p-2 shadow-sm transition-colors focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/15"
          >
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("placeholder")}
              aria-label={t("inputLabel")}
              maxLength={4000}
              rows={2}
              autoFocus
              className="max-h-36 min-h-14 resize-none border-0 bg-transparent px-1.5 py-1.5 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
            />
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="px-1.5 text-[10px] leading-snug text-muted-foreground">
                {t("disclaimer")}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                {input.length > 3500 ? (
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {input.length}/4000
                  </span>
                ) : null}
                <Button
                  type="submit"
                  size="icon"
                  className="size-8 rounded-full shadow-sm shadow-primary/25"
                  disabled={!input.trim() || isLoading}
                  aria-label={t("send")}
                >
                  {isLoading ? (
                    <LoaderCircleIcon
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  ) : (
                    <ArrowUpIcon aria-hidden="true" className="size-4" />
                  )}
                </Button>
              </div>
            </div>
          </form>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
