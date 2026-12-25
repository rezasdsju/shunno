"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  BellIcon,
  CheckCheckIcon,
  InboxIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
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
import {
  deleteDashboardNotification,
  fetchDashboardNotifications,
  markAllDashboardNotificationsRead,
  markDashboardNotificationRead,
} from "@/lib/dashboard-api";
import type { DashboardNotification } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function AdminNotifications() {
  const t = useTranslations("Admin.shell");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<DashboardNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setRefreshing(true);
    }
    try {
      const result = await fetchDashboardNotifications("admin");
      setItems(result.data);
      setUnreadCount(result.meta.unreadCount);
      setStatus("ready");
    } catch {
      if (!silent) {
        setStatus("error");
      }
    } finally {
      if (!silent) {
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchDashboardNotifications("admin")
      .then((result) => {
        if (cancelled) {
          return;
        }
        setItems(result.data);
        setUnreadCount(result.meta.unreadCount);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      void load(true);
    }
  };

  const markRead = async (id: string) => {
    const current = items.find((item) => item.id === id);
    if (!current || current.read) {
      return;
    }
    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, read: true } : item,
      ),
    );
    setUnreadCount((count) => Math.max(0, count - 1));
    try {
      const updated = await markDashboardNotificationRead("admin", id);
      setItems((previous) =>
        previous.map((item) => (item.id === id ? updated : item)),
      );
    } catch {
      void load(true);
    }
  };

  const markAllRead = async () => {
    if (markingAll || unreadCount === 0) {
      return;
    }
    setMarkingAll(true);
    try {
      await markAllDashboardNotificationsRead("admin");
      setItems((previous) =>
        previous.map((item) => ({ ...item, read: true })),
      );
      setUnreadCount(0);
      toast.success(t("markAllReadSuccess"));
    } catch {
      toast.error(t("loadError"));
    } finally {
      setMarkingAll(false);
    }
  };

  const remove = async (
    event: React.MouseEvent<HTMLButtonElement>,
    item: DashboardNotification,
  ) => {
    event.stopPropagation();
    if (busyId) {
      return;
    }
    setBusyId(item.id);
    try {
      await deleteDashboardNotification("admin", item.id);
      setItems((previous) =>
        previous.filter((entry) => entry.id !== item.id),
      );
      if (!item.read) {
        setUnreadCount((count) => Math.max(0, count - 1));
      }
      toast.success(t("deleted"));
    } catch {
      toast.error(t("loadError"));
    } finally {
      setBusyId(null);
    }
  };

  const openNotification = (item: DashboardNotification) => {
    void markRead(item.id);
    setOpen(false);
    if (item.href) {
      router.push(item.href);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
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
          <PopoverPopup className="w-[min(23rem,calc(100vw-1.5rem))] gap-0 p-0">
            <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
              <div>
                <p className="text-sm font-semibold">{t("notifications")}</p>
                <p className="text-[11px] text-muted-foreground">
                  {unreadCount > 0
                    ? t("unreadCount", { count: unreadCount })
                    : t("noNotifications")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("refreshNotifications")}
                  onClick={() => void load()}
                  disabled={refreshing}
                >
                  <RefreshCwIcon
                    aria-hidden="true"
                    className={cn("size-3.5", refreshing && "animate-spin")}
                  />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => void markAllRead()}
                  disabled={unreadCount === 0 || markingAll}
                  className="gap-1 text-[11px]"
                >
                  <CheckCheckIcon aria-hidden="true" className="size-3.5" />
                  {t("markAllRead")}
                </Button>
              </div>
            </div>
            {status === "loading" && items.length === 0 ? (
              <div className="space-y-2 p-4">
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    className="h-12 animate-pulse rounded-xl bg-muted"
                  />
                ))}
              </div>
            ) : status === "error" && items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <p className="text-sm font-medium">{t("loadError")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("loadErrorHint")}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  className="mt-1 gap-1.5"
                  onClick={() => void load()}
                >
                  <RefreshCwIcon aria-hidden="true" className="size-3.5" />
                  {t("retry")}
                </Button>
              </div>
            ) : items.length === 0 ? (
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
                {items.map((item) => {
                  const read = item.read;
                  return (
                    <li key={item.id} className="flex items-start gap-1">
                      <button
                        type="button"
                        onClick={() => openNotification(item)}
                        className={cn(
                          "flex min-w-0 flex-1 cursor-pointer gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted focus-visible:bg-muted",
                          read && "opacity-65",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-1.5 size-2 shrink-0 rounded-full",
                            read ? "bg-muted-foreground/40" : "bg-primary",
                          )}
                        />
                        <span className="min-w-0 flex-1 space-y-0.5">
                          <span className="flex items-start justify-between gap-2">
                            <span className="text-xs leading-snug font-medium">
                              {localized(item.title, locale)}
                            </span>
                            {!read ? (
                              <span
                                aria-hidden="true"
                                className="mt-1 size-1.5 shrink-0 rounded-full bg-primary"
                              />
                            ) : null}
                          </span>
                          <span className="block text-[11px] leading-relaxed text-muted-foreground">
                            {localized(item.body, locale)}
                          </span>
                          <TimeAgo
                            value={item.createdAt}
                            className="block text-[10px] text-muted-foreground/80"
                          />
                        </span>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t("deleteNotification")}
                        disabled={busyId === item.id}
                        onClick={(event) => void remove(event, item)}
                        className="mt-2 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2Icon aria-hidden="true" className="size-3.5" />
                      </Button>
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
