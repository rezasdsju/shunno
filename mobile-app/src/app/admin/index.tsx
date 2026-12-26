import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "@/components/ui/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Screen } from "@/components/ui/screen";
import { SectionTitle } from "@/components/ui/section-title";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useI18n } from "@/i18n/i18n-provider";
import { useTheme } from "@/theme/theme-provider";
import { useAppSession } from "@/lib/session";
import { fetchAdminOverview } from "@/lib/api/authed";
import { toApiErrorMessage } from "@/lib/api/http";
import type { AdminOverview } from "@/lib/api/types";
import { formatDateTime, formatNumber, formatPercent } from "@/lib/format";

export default function AdminOverviewScreen() {
  const router = useRouter();
  const { t, language } = useI18n();
  const { colors, radii } = useTheme();
  const { user, role, isPending } = useAppSession();
  const signedIn = Boolean(user);
  const isAdmin = signedIn && role === "admin";

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      void reloadKey;
      if (!isAdmin) {
        return;
      }
      let active = true;
      fetchAdminOverview()
        .then((result) => {
          if (active) {
            setOverview(result);
            setError(null);
          }
        })
        .catch((loadError: unknown) => {
          if (active) {
            setError(toApiErrorMessage(loadError, t("admin.loadError")));
          }
        })
        .finally(() => {
          if (active) {
            setRefreshing(false);
          }
        });
      return () => {
        active = false;
      };
    }, [isAdmin, reloadKey, t]),
  );

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  if (isPending) {
    return (
      <Screen scroll={false}>
        <AppHeader title={t("admin.title")} onBack={goBack} />
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  if (!signedIn) {
    return (
      <Screen>
        <AppHeader title={t("admin.title")} onBack={goBack} />
        <EmptyState
          icon="lock-closed-outline"
          title={t("common.authRequiredTitle")}
          description={t("admin.adminOnly")}
          actionLabel={t("common.signIn")}
          onAction={() => router.push("/auth/login")}
        />
      </Screen>
    );
  }

  if (!isAdmin) {
    return (
      <Screen>
        <AppHeader title={t("admin.title")} onBack={goBack} />
        <EmptyState
          icon="shield-outline"
          title={t("admin.adminOnly")}
          description={t("common.authRequiredDesc")}
        />
      </Screen>
    );
  }

  if (!overview && error) {
    return (
      <Screen>
        <AppHeader title={t("admin.title")} onBack={goBack} />
        <ErrorState
          message={error}
          retryLabel={t("common.retry")}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </Screen>
    );
  }

  if (!overview) {
    return (
      <Screen scroll={false}>
        <AppHeader title={t("admin.title")} onBack={goBack} />
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  const counts = overview.counts;
  const statCards = [
    { label: t("admin.totalQuestions"), value: counts.questions.total, icon: "help-circle-outline" as const, tone: "primary" as const },
    { label: t("admin.published"), value: counts.questions.published, icon: "checkmark-circle-outline" as const, tone: "success" as const },
    { label: t("admin.draftReview"), value: counts.questions.draft + counts.questions.review, icon: "create-outline" as const, tone: "warning" as const },
    { label: t("admin.students"), value: counts.students, icon: "people-outline" as const, tone: "accent" as const },
    { label: t("admin.examsSubmitted"), value: counts.examSessions.submitted, icon: "document-text-outline" as const, tone: "success" as const },
    { label: t("admin.activeSessions"), value: counts.examSessions.active, icon: "timer-outline" as const, tone: "warning" as const },
  ];
  const categoryCards = [
    { label: t("admin.classes"), value: counts.classes },
    { label: t("admin.subjects"), value: counts.subjects },
    { label: t("admin.chapters"), value: counts.chapters },
    { label: t("common.admin"), value: counts.admins },
  ];
  const difficultyTotal = Math.max(1, overview.difficultyMix.easy + overview.difficultyMix.medium + overview.difficultyMix.hard);
  const difficultyRows = [
    { label: t("questions.easy"), value: overview.difficultyMix.easy, color: colors.success },
    { label: t("questions.medium"), value: overview.difficultyMix.medium, color: colors.warning },
    { label: t("questions.hard"), value: overview.difficultyMix.hard, color: colors.danger },
  ];
  const topSubjectMax = Math.max(1, ...overview.topSubjects.map((item) => item.questionCount));

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        setReloadKey((key) => key + 1);
      }}
    >
      <AppHeader
        title={t("admin.title")}
        subtitle={t("admin.subtitle")}
        onBack={goBack}
        right={<Badge label={t("common.admin")} tone="accent" />}
      />

      {error ? <Text style={[styles.inlineError, { color: colors.danger }]}>{error}</Text> : null}

      <View style={styles.grid}>
        {statCards.map((item) => (
          <Card key={item.label} style={[styles.gridCard, { borderRadius: radii.lg }]}>
            <View style={styles.statTop}>
              <Ionicons
                name={item.icon}
                size={17}
                color={
                  item.tone === "success"
                    ? colors.success
                    : item.tone === "warning"
                      ? colors.warning
                      : item.tone === "accent"
                        ? colors.accent
                        : colors.primary
                }
              />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {formatNumber(item.value, language)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]} numberOfLines={2}>
              {item.label}
            </Text>
          </Card>
        ))}
      </View>

      <Card style={{ gap: 12 }}>
        <SectionTitle title={t("admin.questionBreakdown")} />
        <View style={styles.categoryRow}>
          {categoryCards.map((item) => (
            <View key={item.label} style={styles.categoryItem}>
              <Text style={[styles.categoryValue, { color: colors.text }]}>
                {formatNumber(item.value, language)}
              </Text>
              <Text style={[styles.categoryLabel, { color: colors.textMuted }]} numberOfLines={1}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
        <View style={[styles.statusRow, { borderTopColor: colors.border }]}>
          <Badge label={`${t("admin.active")}: ${formatNumber(counts.questions.active, language)}`} tone="success" />
          <Badge label={`${t("admin.inactive")}: ${formatNumber(counts.questions.inactive, language)}`} tone="neutral" />
          <Badge label={`${t("admin.archived")}: ${formatNumber(counts.questions.archived, language)}`} tone="warning" />
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title={t("admin.difficultyMix")} />
        {difficultyRows.map((row) => (
          <View key={row.label} style={{ gap: 5 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>{row.label}</Text>
              <Text style={[styles.rowValue, { color: colors.textMuted }]}>
                {formatNumber(row.value, language)} · {formatPercent((row.value / difficultyTotal) * 100)}
              </Text>
            </View>
            <ProgressBar value={row.value / difficultyTotal} color={row.color} />
          </View>
        ))}
      </Card>

      {overview.topSubjects.length > 0 ? (
        <Card style={{ gap: 12 }}>
          <SectionTitle title={t("admin.topSubjects")} />
          {overview.topSubjects.map((item) => (
            <View key={item.id} style={{ gap: 5 }}>
              <View style={styles.rowBetween}>
                <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.rowValue, { color: colors.textMuted }]}>
                  {formatNumber(item.questionCount, language)} {t("questions.count")}
                </Text>
              </View>
              <ProgressBar value={item.questionCount / topSubjectMax} />
            </View>
          ))}
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        <SectionTitle title={t("admin.recentSubmissions")} />
        {overview.recentSubmissions.length === 0 ? (
          <Card>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t("admin.noSubmissions")}
            </Text>
          </Card>
        ) : (
          overview.recentSubmissions.map((item) => (
            <Card
              key={item.sessionId}
              style={styles.submissionCard}
              onPress={() =>
                router.push({
                  pathname: "/exam/[sessionId]",
                  params: { sessionId: item.sessionId, owned: "0" },
                })
              }
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.listTitle, { color: colors.text }]} numberOfLines={1}>
                  {item.ownerName || t("common.student")}
                </Text>
                <Text style={[styles.listMeta, { color: colors.textMuted }]}>
                  {item.correctCount}/{item.totalCount} {t("exam.correct")} ·{" "}
                  {formatDateTime(item.submittedAt, language)}
                </Text>
              </View>
              <Badge label={formatPercent(item.percent)} tone="success" />
            </Card>
          ))
        )}
      </View>

      <View style={{ gap: 10 }}>
        <SectionTitle title={t("admin.recentQuestions")} />
        {overview.recentQuestions.length === 0 ? (
          <Card>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t("admin.noQuestions")}
            </Text>
          </Card>
        ) : (
          overview.recentQuestions.map((item) => (
            <Card key={item.id} style={{ gap: 7 }}>
              <Text style={[styles.listTitle, { color: colors.text }]} numberOfLines={3}>
                {item.question}
              </Text>
              <View style={styles.badgeWrap}>
                <Badge label={item.subjectName} tone="primary" />
                {item.chapterName ? <Badge label={item.chapterName} tone="neutral" /> : null}
                <Badge
                  label={
                    item.status === "published"
                      ? t("admin.published")
                      : item.status
                  }
                  tone={item.status === "published" ? "success" : "warning"}
                />
              </View>
              {item.updatedAt ? (
                <Text style={[styles.listMeta, { color: colors.textFaint }]}>
                  {formatDateTime(item.updatedAt, language)}
                </Text>
              ) : null}
            </Card>
          ))
        )}
      </View>

      <Button
        label={t("common.refresh")}
        icon="refresh"
        variant="secondary"
        fullWidth
        onPress={() => setReloadKey((key) => key + 1)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  inlineError: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  gridCard: {
    width: "48.5%",
    gap: 5,
    paddingVertical: 14,
  },
  statTop: {
    marginBottom: 2,
  },
  statValue: {
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  statLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  categoryRow: {
    flexDirection: "row",
    gap: 8,
  },
  categoryItem: {
    flex: 1,
    gap: 2,
  },
  categoryValue: {
    fontSize: 18,
    fontWeight: "900",
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  rowLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
  },
  rowValue: {
    fontSize: 12,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
  },
  submissionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  listTitle: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: "700",
  },
  listMeta: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  badgeWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
});
