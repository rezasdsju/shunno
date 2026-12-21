import type { Language } from "@/lib/language";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "bn", label: "বাংলা", lang: "bn" },
  { value: "en", label: "English", lang: "en" },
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
        "inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5",
        className,
      )}
    >
      {OPTIONS.map((option) => {
        const isActive = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            lang={option.lang}
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-7 cursor-pointer rounded-md px-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-background text-foreground shadow-sm"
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
