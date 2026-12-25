"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AwardIcon,
  BellIcon,
  CheckCheckIcon,
  ClipboardCheckIcon,
  FileQuestionIcon,
  InboxIcon,
  RefreshCwIcon,
  Trash2Icon,
  UserRoundIcon,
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
import type {
  DashboardNotification,
  LocalizedNotificationsText,
} from "@/lib/api/types";
import { useStudentNotifications } from "@/lib/student/notifications-context";
import { cn } from "@/lib/utils";

export type StudentNotificationTypeKey =
  | "exam_result"
  | "exam_submission"
  | "profile_updated"
  | "question_created"
  | "system"
  | "announcement"
  | "exam"
  | "message";

export function resolveNotificationType(
  type: string,
): StudentNotificationTypeKey {
  switch (type) {
    case "exam_result":
    case "exam_submission":
    case "profile_updated":
    case "question_created":
    case "system":
    case "announcement":
    case "exam":
    case "message":
      return type;
    default:
      return "system";
  }
}

export function notificationTypeIcon(type: string) {
  switch (resolveNotificationType(type)) {
    case "exam_result":
      return AwardIcon;
    case "exam_submission":
      return ClipboardCheckIcon;
    case "profile_updated":
      return UserRoundIcon;
    case "question_created":
      return FileQuestionIcon;
    default:
      return BellIcon;
  }
}

export function localizedNotificationText(
  text: LocalizedNotificationsText,
  locale: string,
): string {
  const primary = locale === "bn" ? text.bn : text.en;
  return primary || text.en || text.bn;
}

export function StudentNotificationsBell() {
  const t = useTranslations("Student.notifications");
  const tTypes = useTranslations("Student.notifications.types");
  const locale = useLocale();
  const router = useRouter();
  const {
    items,
    unreadCount,
    status,
    refreshing,
    refresh,
    markRead,
    markAllRead,
    remove,
  } = useStudentNotifications();
  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      void refresh(true);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) {
      return;
    }
    setMarkingAll(true);
    try {
      const ok = await markAllRead();
      if (ok) {
        toast.success(t("markAllReadSuccess"));
      } else {
        toast.error(t("loadError"), { description: t("loadErrorHint") });
      }
    } finally {
      setMarkingAll(false);
    }
  };

  const handleRefresh = async () => {
    const ok = await refresh();
    if (!ok) {
      toast.error(t("loadError"), { description: t("loadErrorHint") });
    }
  };

  const handleRemove = async (
    event: React.MouseEvent<HTMLButtonElement>,
    item: DashboardNotification,
  ) => {
    event.stopPropagation();
    if (busyId) {
      return;
    }
    setBusyId(item.id);
    try {
      const ok = await remove(item.id);
      if (ok) {
        toast.success(t("deleted"));
      } else {
        toast.error(t("loadError"), { description: t("loadErrorHint") });
      }
    } finally {
      setBusyId(null);
    }
  };

  const openNotification = async (item: DashboardNotification) => {
    if (!item.read) {
      void markRead(item.id);
    }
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
            aria-label={
              unreadCount > 0
                ? `${t("title")}, ${t("unreadCount", { count: unreadCount })}`
                : t("title")
            }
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
                <p className="text-sm font-semibold">{t("title")}</p>
                <p className="text-[11px] text-muted-foreground">
                  {unreadCount > 0
                    ? t("unreadCount", { count: unreadCount })
                    : t("empty")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("refreshNotifications")}
                  onClick={() => void handleRefresh()}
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
                  onClick={() => void handleMarkAllRead()}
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
                  onClick={() => void handleRefresh()}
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
                <p className="text-sm font-medium">{t("empty")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("emptyDescription")}
                </p>
              </div>
            ) : (
              <ul className="max-h-96 overflow-y-auto p-1.5 [scrollbar-width:thin]">
                {items.map((item) => {
                  const Icon = notificationTypeIcon(item.type);
                  const typeKey = resolveNotificationType(item.type);
                  return (
                    <li key={item.id} className="flex items-start gap-1">
                      <button
                        type="button"
                        onClick={() => void openNotification(item)}
                        className={cn(
                          "flex min-w-0 flex-1 cursor-pointer gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted focus-visible:bg-muted",
                          item.read && "opacity-65",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
                            item.read
                              ? "bg-muted text-muted-foreground"
                              : "bg-primary/10 text-primary",
                          )}
                        >
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1 space-y-0.5">
                          <span className="flex items-start justify-between gap-2">
                            <span className="text-xs leading-snug font-medium">
                              {localizedNotificationText(item.title, locale)}
                            </span>
                            {!item.read ? (
                              <span
                                aria-hidden="true"
                                className="mt-1 size-1.5 shrink-0 rounded-full bg-primary"
                              />
                            ) : null}
                          </span>
                          <span className="block text-[11px] leading-relaxed text-muted-foreground">
                            {localizedNotificationText(item.body, locale)}
                          </span>
                          <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground/80">
                            <span>{tTypes(typeKey)}</span>
                            <span aria-hidden="true">·</span>
                            <TimeAgo value={item.createdAt} />
                          </span>
                        </span>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t("deleteNotification")}
                        disabled={busyId === item.id}
                        onClick={(event) => void handleRemove(event, item)}
                        className="mt-2 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2Icon aria-hidden="true" className="size-3.5" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="border-t border-border/70 p-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push("/dashboard/student/notifications");
                }}
                className="w-full cursor-pointer rounded-lg px-3 py-2 text-center text-xs font-medium text-primary outline-none transition-colors hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring"
              >
                {t("viewAll")}
              </button>
            </div>
          </PopoverPopup>
        </PopoverPositioner>
      </PopoverPortal>
    </Popover>
  );
}
