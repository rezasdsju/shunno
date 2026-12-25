"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRightIcon,
  CheckCheckIcon,
  InboxIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/student/ui/page-header";
import { EmptyState } from "@/components/student/ui/empty-state";
import { StatusBadge } from "@/components/student/ui/status-badge";
import {
  localizedNotificationText,
  notificationTypeIcon,
  resolveNotificationType,
} from "@/components/student/student-notifications-bell";
import type { DashboardNotification } from "@/lib/api/types";
import { useStudentNotifications } from "@/lib/student/notifications-context";
import { formatDateTime, formatNumber } from "@/lib/student/format";

type Filter = "all" | "unread";

export default function NotificationsPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Student.notifications");
  const tTypes = useTranslations("Student.notifications.types");
  const tActions = useTranslations("Student.actions");
  const {
    items,
    total,
    unreadCount,
    status,
    refreshing,
    refresh,
    markRead,
    markAllRead,
    remove,
  } = useStudentNotifications();
  const [filter, setFilter] = useState<Filter>("all");
  const [markingAll, setMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = items.filter(
    (item) => filter === "all" || !item.read,
  );

  const handleRefresh = async () => {
    const ok = await refresh();
    if (!ok) {
      toast.error(t("loadError"), { description: t("loadErrorHint") });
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

  const handleMarkRead = async (id: string) => {
    const ok = await markRead(id);
    if (!ok) {
      toast.error(t("loadError"), { description: t("loadErrorHint") });
    }
  };

  const handleRemove = async (item: DashboardNotification) => {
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

  const handleOpen = (item: DashboardNotification) => {
    if (!item.read) {
      void markRead(item.id);
    }
    if (item.href) {
      router.push(item.href);
    }
  };

  const tabs: Array<{ value: Filter; label: string }> = [
    { value: "all", label: t("all") },
    { value: "unread", label: t("unread") },
  ];

  const initialLoading = status === "loading" && items.length === 0;
  const initialError = status === "error" && items.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("title")}
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
            >
              <RefreshCwIcon
                aria-hidden="true"
                className={refreshing ? "size-4 animate-spin" : "size-4"}
              />
              {t("refresh")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleMarkAllRead()}
              disabled={unreadCount === 0 || markingAll}
            >
              <CheckCheckIcon aria-hidden="true" className="size-4" />
              {t("markAllRead")}
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">{t("all")}</p>
            <p className="text-2xl font-semibold tabular-nums">
              {formatNumber(total, locale)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">{t("unread")}</p>
            <p className="text-2xl font-semibold tabular-nums">
              {formatNumber(unreadCount, locale)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Button
            key={tab.value}
            type="button"
            size="sm"
            variant={filter === tab.value ? "default" : "outline"}
            onClick={() => setFilter(tab.value)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {initialLoading ? (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <Card key={index} className="py-4">
              <CardContent className="flex items-start gap-3 py-0">
                <div className="size-10 shrink-0 animate-pulse rounded-xl bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-44 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-full animate-pulse rounded bg-muted" />
                  <div className="h-3 w-24 animate-pulse rounded bg-muted" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : initialError ? (
        <Card>
          <EmptyState
            icon={RefreshCwIcon}
            title={t("loadError")}
            description={t("loadErrorHint")}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => void handleRefresh()}
              >
                <RefreshCwIcon aria-hidden="true" className="size-3.5" />
                {t("retry")}
              </Button>
            }
          />
        </Card>
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={filter === "unread" ? CheckCheckIcon : InboxIcon}
            title={
              filter === "unread" ? t("emptyUnread") : t("empty")
            }
            description={
              filter === "unread"
                ? t("emptyUnreadDescription")
                : t("emptyDescription")
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const Icon = notificationTypeIcon(item.type);
            const typeKey = resolveNotificationType(item.type);
            return (
              <Card
                key={item.id}
                className={
                  item.read
                    ? "py-4"
                    : "border-primary/20 py-4"
                }
              >
                <CardContent className="flex flex-col gap-3 py-0 sm:flex-row sm:items-start">
                  <span
                    className={
                      item.read
                        ? "bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl"
                        : "bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl"
                    }
                  >
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">
                        {localizedNotificationText(item.title, locale)}
                      </p>
                      <Badge variant="secondary">{tTypes(typeKey)}</Badge>
                      <StatusBadge
                        tone={item.read ? "neutral" : "primary"}
                      >
                        {item.read ? tActions("read") : tActions("unread")}
                      </StatusBadge>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {localizedNotificationText(item.body, locale)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDateTime(item.createdAt, locale)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {item.href ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => handleOpen(item)}
                      >
                        {t("open")}
                        <ArrowRightIcon
                          aria-hidden="true"
                          className="size-3.5"
                        />
                      </Button>
                    ) : null}
                    {!item.read ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => void handleMarkRead(item.id)}
                      >
                        <CheckCheckIcon
                          aria-hidden="true"
                          className="size-4"
                        />
                        {t("markRead")}
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("deleteNotification")}
                      title={t("deleteNotification")}
                      disabled={busyId === item.id}
                      onClick={() => void handleRemove(item)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2Icon aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/dashboard/student/profile"
          className="text-xs font-medium text-primary hover:underline"
        >
          {t("preferences")}
        </Link>
      </div>
    </div>
  );
}
