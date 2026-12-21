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
        "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground shadow-sm transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <SunIcon aria-hidden="true" className="size-3.5 dark:hidden" />
      <MoonIcon aria-hidden="true" className="hidden size-3.5 dark:block" />
      <span className="dark:hidden">{labels.light}</span>
      <span className="hidden dark:inline">{labels.dark}</span>
    </button>
  );
}
