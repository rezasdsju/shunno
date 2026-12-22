"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { BellIcon, CheckCheckIcon, InboxIcon } from "lucide-react";
import { TimeAgo } from "@/components/admin/ui/time-ago";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverPopup,
  PopoverPositioner,
  PopoverPortal,
  PopoverTrigger,
} from "@/components/ui/popover";
import { localized } from "@/lib/admin/format";
import { useAdminStore } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

const READ_STORAGE_KEY = "shunno-admin-read-alerts-v1";

const SEVERITY_DOT: Record<string, string> = {
  low: "bg-sky-500",
  medium: "bg-amber-500",
  high: "bg-orange-500",
  critical: "bg-destructive",
};

function loadReadIds(): string[] {
  try {
    if (typeof window === "undefined") {
      return [];
    }
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function AdminNotifications() {
  const t = useTranslations("Admin.shell");
  const locale = useLocale();
  const { alerts } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>(() => loadReadIds());

  const persist = (ids: string[]) => {
    setReadIds(ids);
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Read state is a convenience; the preview keeps working without storage.
    }
  };

  const unreadCount = useMemo(() => {
    const read = new Set(readIds);
    return alerts.filter((alert) => !read.has(alert.id)).length;
  }, [alerts, readIds]);

  const markAllRead = () => {
    persist(alerts.map((alert) => alert.id));
  };

  const markRead = (id: string) => {
    if (readIds.includes(id)) {
      return;
    }
    persist([...readIds, id]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={t("notifications")}
            className="relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border/70 bg-background/70 text-foreground shadow-sm transition-colors outline-none hover:border-primary/30 hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          />
        }
      >
        <BellIcon aria-hidden="true" className="size-4" />
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-white tabular-nums ring-2 ring-background"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverPositioner sideOffset={10} align="end">
          <PopoverPopup className="w-[min(22rem,calc(100vw-1.5rem))] gap-0 p-0">
            <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
              <div>
                <p className="text-sm font-semibold">{t("notifications")}</p>
                <p className="text-[11px] text-muted-foreground">
                  {unreadCount > 0
                    ? `${unreadCount} ${t("notifications").toLowerCase()}`
                    : t("noNotifications")}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={markAllRead}
                disabled={unreadCount === 0}
                className="gap-1 text-[11px]"
              >
                <CheckCheckIcon aria-hidden="true" className="size-3.5" />
                {t("markAllRead")}
              </Button>
            </div>
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <InboxIcon aria-hidden="true" className="size-5" />
                </span>
                <p className="text-sm font-medium">{t("noNotifications")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("noNotificationsHint")}
                </p>
              </div>
            ) : (
              <ul className="max-h-96 overflow-y-auto p-1.5 [scrollbar-width:thin]">
                {alerts.map((alert) => {
                  const read = readIds.includes(alert.id);
                  return (
                    <li key={alert.id}>
                      <Link
                        href={alert.href}
                        onClick={() => {
                          markRead(alert.id);
                          setOpen(false);
                        }}
                        className={cn(
                          "flex gap-3 rounded-xl px-3 py-2.5 outline-none transition-colors hover:bg-muted focus-visible:bg-muted",
                          read && "opacity-60",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-1.5 size-2 shrink-0 rounded-full",
                            SEVERITY_DOT[alert.severity] ?? "bg-muted-foreground",
                          )}
                        />
                        <span className="min-w-0 flex-1 space-y-0.5">
                          <span className="flex items-start justify-between gap-2">
                            <span className="text-xs leading-snug font-medium">
                              {localized(alert.title, locale)}
                            </span>
                            {!read ? (
                              <span
                                aria-hidden="true"
                                className="mt-1 size-1.5 shrink-0 rounded-full bg-primary"
                              />
                            ) : null}
                          </span>
                          <span className="block text-[11px] leading-relaxed text-muted-foreground">
                            {localized(alert.description, locale)}
                          </span>
                          <TimeAgo
                            value={alert.time}
                            className="block text-[10px] text-muted-foreground/80"
                          />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </PopoverPopup>
        </PopoverPositioner>
      </PopoverPortal>
    </Popover>
  );
}
