"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

type ThemeToggleProps = {
  labels: {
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
        "group/theme relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-border/70 bg-background/70 text-foreground shadow-sm transition-all duration-300 outline-none hover:border-primary/30 hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <SunIcon
        aria-hidden="true"
        className="size-4 rotate-0 scale-100 transition-all duration-500 ease-out group-hover/theme:rotate-45 dark:-rotate-90 dark:scale-0"
      />
      <MoonIcon
        aria-hidden="true"
        className="absolute size-4 -rotate-90 scale-0 transition-all duration-500 ease-out group-hover/theme:-rotate-45 dark:rotate-0 dark:scale-100"
      />
    </button>
  );
}
