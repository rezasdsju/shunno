"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

type ThemeToggleProps = {
  labels: {
    light: string;
    dark: string;
    toggle: string;
  };
  className?: string;
};

export function ThemeToggle({ labels, className }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label={labels.toggle}
      title={labels.toggle}
      className={cn(
        "group/theme inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3 text-xs font-medium text-foreground shadow-sm transition-colors duration-200 outline-none hover:border-border hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <SunIcon
        aria-hidden="true"
        className="size-4 shrink-0 transition-transform duration-300 group-hover/theme:rotate-12 dark:hidden"
      />
      <MoonIcon
        aria-hidden="true"
        className="hidden size-4 shrink-0 transition-transform duration-300 group-hover/theme:-rotate-12 dark:block"
      />
      <span className="leading-none dark:hidden">{labels.light}</span>
      <span className="hidden leading-none dark:inline">{labels.dark}</span>
    </button>
  );
}
