"use client";

import { MicIcon, MicOffIcon, SquareIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SpeechLanguage } from "@/hooks/use-speech-recognition";
import { cn } from "@/lib/utils";

type VoiceLanguageBarProps = {
  isSupported: boolean;
  language: SpeechLanguage;
  onLanguageChange: (lang: SpeechLanguage) => void;
  isListening: boolean;
  interimTranscript: string;
  error: string | null;
  onStop: () => void;
  onClearError: () => void;
};

export function VoiceLanguageBar({
  isSupported,
  language,
  onLanguageChange,
  isListening,
  interimTranscript,
  error,
  onStop,
  onClearError,
}: VoiceLanguageBarProps) {
  const isBn = language === "bn-BD";

  return (
    <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <span
            className={cn(
              "inline-flex size-6 items-center justify-center rounded-full transition-colors",
              isListening
                ? "animate-pulse bg-rose-500/15 text-rose-600 dark:text-rose-400"
                : "bg-primary/10 text-primary",
            )}
          >
            {isSupported ? (
              <MicIcon aria-hidden="true" className="size-3.5" />
            ) : (
              <MicOffIcon aria-hidden="true" className="size-3.5" />
            )}
          </span>
          <span>
            {isBn ? "ভয়েস ইনপুট (ঐচ্ছিক)" : "Voice Input (Optional)"}
          </span>
          {isListening ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
              <span className="size-1.5 animate-ping rounded-full bg-rose-500" />
              {isBn ? "শোনা হচ্ছে..." : "Listening..."}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label={isBn ? "ভয়েস ভাষা নির্বাচন" : "Voice recognition language"}
            className="inline-flex rounded-lg border border-border/70 bg-background p-0.5"
          >
            <button
              type="button"
              onClick={() => onLanguageChange("bn-BD")}
              aria-pressed={language === "bn-BD"}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                language === "bn-BD"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              বাংলা (bn-BD)
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange("en-US")}
              aria-pressed={language === "en-US"}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                language === "en-US"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              English (en-US)
            </button>
          </div>

          {isListening ? (
            <Button
              type="button"
              variant="destructive"
              size="xs"
              className="gap-1"
              onClick={onStop}
            >
              <SquareIcon aria-hidden="true" className="size-3 fill-current" />
              {isBn ? "থামান" : "Stop"}
            </Button>
          ) : null}
        </div>
      </div>

      {!isSupported ? (
        <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
          {isBn
            ? "এই ব্রাউজারে Web Speech API সাপোর্ট নেই। ম্যানুয়াল টাইপিং সম্পূর্ণ চালু আছে (ভয়েস ইনপুটের জন্য Chrome বা Edge ব্যবহার করুন)।"
            : "Web Speech API is not supported in this browser. Manual typing works normally (use Chrome or Edge for voice dictation)."}
        </p>
      ) : isListening && interimTranscript ? (
        <p className="truncate rounded-md bg-background/70 px-2.5 py-1 text-[11px] text-muted-foreground italic">
          {interimTranscript}
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/[0.06] px-2.5 py-1.5 text-[11px] text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onClearError}
            aria-label={isBn ? "বার্তা বন্ধ করুন" : "Dismiss message"}
            className="mt-0.5 shrink-0 cursor-pointer rounded p-0.5 hover:bg-destructive/10"
          >
            <XIcon aria-hidden="true" className="size-3" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

type VoiceMicButtonProps = {
  isSupported: boolean;
  isActive: boolean;
  language: SpeechLanguage;
  fieldLabel: string;
  onClick: () => void;
  className?: string;
};

export function VoiceMicButton({
  isSupported,
  isActive,
  language,
  fieldLabel,
  onClick,
  className,
}: VoiceMicButtonProps) {
  const isBn = language === "bn-BD";
  const label = isActive
    ? isBn
      ? `${fieldLabel} ভয়েস ইনপুট থামান`
      : `Stop voice input for ${fieldLabel}`
    : isBn
      ? `${fieldLabel} ভয়েস ইনপুট শুরু করুন (${language})`
      : `Start voice input for ${fieldLabel} (${language})`;

  return (
    <Button
      type="button"
      variant={isActive ? "destructive" : "outline"}
      size="icon-sm"
      disabled={!isSupported}
      onClick={onClick}
      aria-pressed={isActive}
      aria-label={label}
      title={
        !isSupported
          ? isBn
            ? "এই ব্রাউজার ভয়েস ইনপুট সাপোর্ট করে না"
            : "Voice input not supported in this browser"
          : label
      }
      className={cn(
        "shrink-0 transition-all",
        isActive && "animate-pulse ring-2 ring-rose-500/40",
        className,
      )}
    >
      {isActive ? (
        <SquareIcon aria-hidden="true" className="size-3.5 fill-current" />
      ) : isSupported ? (
        <MicIcon aria-hidden="true" className="size-3.5" />
      ) : (
        <MicOffIcon aria-hidden="true" className="size-3.5" />
      )}
    </Button>
  );
}
