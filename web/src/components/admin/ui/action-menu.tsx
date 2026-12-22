"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { MoreHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverPopup,
  PopoverPortal,
  PopoverPositioner,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type ActionMenuItem = {
  label: string;
  icon?: LucideIcon;
  onSelect?: () => void;
  href?: string;
  variant?: "default" | "destructive";
  disabled?: boolean;
  separatorBefore?: boolean;
};

export function ActionMenu({
  items,
  label,
  trigger,
  align = "end",
}: {
  items: ActionMenuItem[];
  label: string;
  trigger?: ReactNode;
  align?: "start" | "center" | "end";
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          trigger ? (
            <span className="inline-flex" />
          ) : (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              className="text-muted-foreground hover:text-foreground"
            />
          )
        }
      >
        {trigger ?? <MoreHorizontalIcon aria-hidden="true" />}
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverPositioner sideOffset={6} align={align} className="z-50">
          <PopoverPopup className="w-52 gap-0.5 p-1.5">
            {items.map((item) => {
              const Icon = item.icon;
              const itemClassName = cn(
                "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm outline-none transition-colors",
                item.variant === "destructive"
                  ? "text-destructive hover:bg-destructive/10 focus-visible:bg-destructive/10"
                  : "text-foreground hover:bg-muted focus-visible:bg-muted",
                item.disabled && "pointer-events-none opacity-50",
              );
              const content = (
                <>
                  {Icon ? <Icon aria-hidden="true" className="size-4 shrink-0" /> : null}
                  <span className="truncate">{item.label}</span>
                </>
              );
              return (
                <div key={item.label}>
                  {item.separatorBefore ? (
                    <div className="my-1 h-px bg-border/70" />
                  ) : null}
                  {item.href ? (
                    <Link
                      href={item.href}
                      className={itemClassName}
                      onClick={() => setOpen(false)}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={item.disabled}
                      className={itemClassName}
                      onClick={() => {
                        setOpen(false);
                        item.onSelect?.();
                      }}
                    >
                      {content}
                    </button>
                  )}
                </div>
              );
            })}
          </PopoverPopup>
        </PopoverPositioner>
      </PopoverPortal>
    </Popover>
  );
}
