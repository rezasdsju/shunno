import { preloadMessages } from "@/lib/i18n-messages";
import type { Language } from "@/lib/language";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "bn", label: "বাংলা", lang: "bn", fontClassName: "font-bengali" },
  { value: "en", label: "English", lang: "en", fontClassName: "font-sans" },
] as const;

type LanguageToggleProps = {
  value: Language;
  onChange: (language: Language) => void;
  label: string;
  className?: string;
};

export function LanguageToggle({
  value,
  onChange,
  label,
  className,
}: LanguageToggleProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "relative inline-flex h-9 items-center rounded-full border border-border/70 bg-muted/50 p-1 shadow-inner",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-1 left-1 w-14 rounded-full bg-background shadow-sm ring-1 ring-primary/15 transition-transform duration-300 ease-out",
          value === "en" ? "translate-x-full" : "translate-x-0",
        )}
      />
      {OPTIONS.map((option) => {
        const isActive = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            lang={option.lang}
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            onPointerEnter={() => preloadMessages(option.value)}
            onPointerDown={() => preloadMessages(option.value)}
            onFocus={() => preloadMessages(option.value)}
            className={cn(
              "relative z-10 flex h-7 w-14 cursor-pointer items-center justify-center rounded-full text-xs leading-none font-medium transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
              option.fontClassName,
              isActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
