"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CalendarCheckIcon,
  CheckCheckIcon,
  MegaphoneIcon,
  MessageCircleIcon,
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
import { useStudentData } from "@/lib/student/store";
import type { NotificationType } from "@/lib/student/types";
import { formatDate } from "@/lib/student/format";

type Filter = "all" | "unread";

const TYPE_ICONS: Record<NotificationType, typeof MegaphoneIcon> = {
  announcement: MegaphoneIcon,
  exam: CalendarCheckIcon,
  message: MessageCircleIcon,
};

export default function NotificationsPage() {
  const { data, actions } = useStudentData();
  const locale = useLocale();
  const t = useTranslations("Student.notifications");
  const tActions = useTranslations("Student.actions");
  const tTypes = useTranslations("Student.notifications.types");
  const [filter, setFilter] = useState<Filter>("all");

  const notifications = useMemo(
    () => [...data.notifications].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    ),
    [data.notifications],
  );

  const unreadCount = notifications.filter((item) => !item.read).length;
  const visible = notifications.filter(
    (item) => filter === "all" || !item.read,
  );

  const markAllRead = () => {
    actions.markAllNotificationsRead();
    toast.success(t("markAllReadSuccess"));
  };

  const markRead = (id: string) => {
    actions.markNotificationRead(id);
  };

  const tabs: Array<{ value: Filter; label: string }> = [
    { value: "all", label: t("all") },
    { value: "unread", label: t("unread") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("title")}
        title={t("title")}
        description={t("description")}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            <CheckCheckIcon aria-hidden="true" className="size-4" />
            {t("markAllRead")}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">{t("all")}</p>
            <p className="text-2xl font-semibold tabular-nums">
              {notifications.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">{t("unread")}</p>
            <p className="text-2xl font-semibold tabular-nums">
              {unreadCount}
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

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={CheckCheckIcon}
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
            const Icon = TYPE_ICONS[item.type];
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
                      <p className="text-sm font-semibold">{item.title}</p>
                      <Badge variant="secondary">
                        {tTypes(item.type)}
                      </Badge>
                      <StatusBadge
                        tone={item.read ? "neutral" : "primary"}
                      >
                        {item.read ? tActions("read") : tActions("unread")}
                      </StatusBadge>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.body}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDate(item.date, locale)}
                    </p>
                  </div>
                  {!item.read ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => markRead(item.id)}
                    >
                      <CheckCheckIcon
                        aria-hidden="true"
                        className="size-4"
                      />
                      {t("markRead")}
                    </Button>
                  ) : null}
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