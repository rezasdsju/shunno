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
        "inline-flex h-9 items-center rounded-full border border-border/70 bg-muted/40 p-1",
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
              "flex h-7 cursor-pointer items-center rounded-full px-2.5 text-xs leading-none font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
              option.fontClassName,
              isActive
                ? "bg-background text-foreground shadow-sm ring-1 ring-border/60"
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
