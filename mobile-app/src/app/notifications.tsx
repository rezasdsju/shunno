import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "@/components/ui/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useI18n } from "@/i18n/i18n-provider";
import { useToast } from "@/providers/toast-provider";
import { useTheme } from "@/theme/theme-provider";
import { useAppSession } from "@/lib/session";
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api/authed";
import { toApiErrorMessage } from "@/lib/api/http";
import type {
  DashboardNotification,
  NotificationListResult,
} from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";

type Filter = "all" | "unread";

export default function NotificationsScreen() {
  const router = useRouter();
  const { t, language } = useI18n();
  const { showToast } = useToast();
  const { colors, radii } = useTheme();
  const { user, role, isPending } = useAppSession();
  const signedIn = Boolean(user);

  const [filter, setFilter] = useState<Filter>("all");
  const [list, setList] = useState<NotificationListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void reloadKey;
      if (!signedIn) {
        setLoading(false);
        return;
      }
      let active = true;
      fetchNotifications(role, filter)
        .then((result) => {
          if (active) {
            setList(result);
            setLoadError(null);
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setLoadError(toApiErrorMessage(error, t("notifications.loadError")));
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
            setRefreshing(false);
          }
        });
      return () => {
        active = false;
      };
    }, [filter, reloadKey, role, signedIn, t]),
  );

  const showError = (error: unknown, fallback: string) => {
    showToast(toApiErrorMessage(error, fallback), "error");
  };

  const handleMarkAll = async () => {
    if (markingAll || !list || list.meta.unreadCount === 0) {
      return;
    }
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(role);
      setList((current) =>
        current
          ? {
              data: current.data.map((item) => ({ ...item, read: true })),
              meta: { ...current.meta, unreadCount: 0 },
            }
          : current,
      );
     if (filter === "unread") {
        setList((current) =>
          current
            ? {
                data: [],
                meta: { ...current.meta, unreadCount: 0 },
              }
            : current,
        );
      }
    } catch (error: unknown) {
      showError(error, t("notifications.loadError"));
    } finally {
      setMarkingAll(false);
    }
  };

  const handleMarkRead = async (item: DashboardNotification) => {
    if (item.read || busyId) {
      return;
    }
    setBusyId(item.id);
    try {
      await markNotificationRead(role, item.id);
      setList((current) => {
        if (!current) {
          return current;
        }
        const data =
          filter === "unread"
            ? current.data.filter((entry) => entry.id !== item.id)
            : current.data.map((entry) =>
                entry.id === item.id ? { ...entry, read: true } : entry,
              );
        return {
          data,
          meta: {
            ...current.meta,
            unreadCount: Math.max(0, current.meta.unreadCount - 1),
          },
        };
      });
    } catch (error: unknown) {
      showError(error, t("notifications.loadError"));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: DashboardNotification) => {
    if (busyId) {
      return;
    }
    setBusyId(item.id);
    try {
      await deleteNotification(role, item.id);
      setList((current) => {
        if (!current) {
          return current;
        }
        return {
          data: current.data.filter((entry) => entry.id !== item.id),
          meta: {
            total: Math.max(0, current.meta.total - 1),
            unreadCount: Math.max(
              0,
              current.meta.unreadCount - (item.read ? 0 : 1),
            ),
          },
        };
      });
    } catch (error: unknown) {
      showError(error, t("notifications.deleteError"));
    } finally {
      setBusyId(null);
    }
  };

  const changeFilter = (next: Filter) => {
    if (next === filter) {
      return;
    }
    setFilter(next);
    setLoading(true);
  };

  const refresh = () => {
    setRefreshing(true);
    setReloadKey((key) => key + 1);
  };

  if (isPending) {
    return (
      <Screen scroll={false}>
        <AppHeader title={t("notifications.title")} onBack={() => router.back()} />
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  if (!signedIn) {
    return (
      <Screen>
        <AppHeader title={t("notifications.title")} onBack={() => router.back()} />
        <EmptyState
          icon="lock-closed-outline"
          title={t("common.authRequiredTitle")}
          description={t("common.authRequiredDesc")}
          actionLabel={t("common.signIn")}
          onAction={() => router.push("/auth/login")}
        />
      </Screen>
    );
  }

  const unreadCount = list?.meta.unreadCount ?? 0;
  const items = list?.data ?? [];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <AppHeader
        title={t("notifications.title")}
        onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        right={
          unreadCount > 0 ? (
            <Badge label={String(unreadCount)} tone="danger" />
          ) : undefined
        }
      />

      <SegmentedControl
        value={filter}
        onChange={(next) => changeFilter(next as Filter)}
        options={[
          { label: t("notifications.all"), value: "all", icon: "notifications-outline" },
          { label: t("notifications.unread"), value: "unread", icon: "ellipse-outline" },
        ]}
      />

      {unreadCount > 0 ? (
        <Button
          label={t("notifications.markAllRead")}
          icon="checkmark-done-outline"
          variant="secondary"
          size="sm"
          loading={markingAll}
          onPress={() => void handleMarkAll()}
        />
      ) : null}

      {loading && !list ? (
        <LoadingState label={t("common.loading")} />
      ) : loadError && !list ? (
        <ErrorState
          message={loadError}
          retryLabel={t("common.retry")}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon="notifications-off-outline"
          title={
            filter === "unread"
              ? t("notifications.emptyUnread")
              : t("notifications.empty")
          }
        />
      ) : (
        <View style={{ gap: 10 }}>
          {loadError ? (
            <Text style={[styles.errorText, { color: colors.danger }]}>{loadError}</Text>
          ) : null}
          {items.map((item) => {
            const title =
              language === "bn"
                ? item.title.bn || item.title.en
                : item.title.en || item.title.bn;
            const body =
              language === "bn"
                ? item.body.bn || item.body.en
                : item.body.en || item.body.bn;
            // Localized text can legitimately be empty; fall back to the event type.
            const heading = title || item.type;
            const isBusy = busyId === item.id;
            return (
              <Card
                key={item.id}
                style={{
                  gap: 8,
                  borderColor: item.read ? colors.cardBorder : colors.primary,
                  opacity: isBusy ? 0.6 : 1,
                }}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.titleRow}>
                    {!item.read ? (
                      <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                    ) : null}
                    <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
                      {heading}
                    </Text>
                  </View>
                  {!item.read ? <Badge label={t("notifications.unread")} tone="primary" /> : null}
                </View>
                {body ? (
                  <Text style={[styles.body, { color: colors.textMuted }]}>{body}</Text>
                ) : null}
                <View style={styles.footerRow}>
                  <Text style={[styles.date, { color: colors.textFaint }]}>
                    {formatDateTime(item.createdAt, language)}
                  </Text>
                  <View style={styles.actions}>
                    {!item.read ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t("notifications.markRead")}
                        hitSlop={6}
                        disabled={isBusy}
                        onPress={() => void handleMarkRead(item)}
                        style={[
                          styles.iconAction,
                          { backgroundColor: colors.primarySoft, borderRadius: radii.sm },
                        ]}
                      >
                        <Ionicons name="checkmark" size={17} color={colors.primary} />
                      </Pressable>
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t("common.delete")}
                      hitSlop={6}
                      disabled={isBusy}
                      onPress={() => void handleDelete(item)}
                      style={[
                        styles.iconAction,
                        { backgroundColor: colors.dangerSoft, borderRadius: radii.sm },
                      ]}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  errorText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  titleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
  title: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: "800",
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 2,
  },
  date: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "600",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  iconAction: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
});
