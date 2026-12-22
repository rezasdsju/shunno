import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type PanelProps = Omit<ComponentProps<"section">, "title"> & {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  contentClassName?: string;
  flush?: boolean;
};

export function Panel({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
  flush,
  ...props
}: PanelProps) {
  return (
    <section
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-border/70 bg-card text-card-foreground shadow-sm",
        className,
      )}
      {...props}
    >
      {title || action ? (
        <div className="flex flex-col gap-2 border-b border-border/60 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div className="min-w-0 space-y-0.5">
            {title ? (
              <h2 className="text-sm leading-tight font-semibold tracking-tight">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn(flush ? "" : "p-4 sm:p-5", contentClassName)}>
        {children}
      </div>
    </section>
  );
}
