"use client";

import { useTheme } from "next-themes";
import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  const { theme } = useTheme();

  return (
    <SonnerToaster
      theme={theme as "light" | "dark" | "system"}
      position="top-center"
      offset={{ top: "5rem", bottom: "1.5rem" }}
      richColors
      closeButton
      toastOptions={{
        duration: 4000,
        classNames: {
          toast:
            "rounded-2xl border-border/70 bg-background/95 text-foreground shadow-xl shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-background/95",
          description: "text-muted-foreground",
          actionButton:
            "bg-primary text-primary-foreground hover:bg-primary/90",
          cancelButton:
            "bg-muted text-muted-foreground hover:bg-muted/80",
          closeButton:
            "text-muted-foreground hover:text-foreground",
        },
      }}
    />
  );
}