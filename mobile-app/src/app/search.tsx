import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { AppHeader } from "@/components/ui/app-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { TextField } from "@/components/ui/text-field";
import { useI18n } from "@/i18n/i18n-provider";
import { useTheme } from "@/theme/theme-provider";
import { useAppSession } from "@/lib/session";
import { searchDashboard } from "@/lib/api/authed";
import { toApiErrorMessage } from "@/lib/api/http";
import type {
  AdminSearchResult,
  StudentSearchResult,
} from "@/lib/api/types";
import {
  formatDate,
  formatNumber,
  formatPercent,
} from "@/lib/format";

type SearchResult = AdminSearchResult | StudentSearchResult;

const DIFFICULTY_KEYS = new Set(["easy", "medium", "hard"]);

export default function SearchScreen() {
  const router = useRouter();
  const { t, language, isBangla } = useI18n();
  const { colors } = useTheme();
  const { user, role, isPending } = useAppSession();
  const signedIn = Boolean(user);
  const isAdmin = signedIn && role === "admin";

  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = query.trim();
      setDebounced(next);
      if (next.length >= 2) {
        setLoading(true);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (debounced.length < 2) {
      return;
    }
    let active = true;
    searchDashboard(role, debounced)
      .then((next) => {
        if (!active) {
          return;
        }
        setResult(next);
        setError(null);
      })
      .catch((searchError: unknown) => {
        if (!active) {
          return;
        }
        setError(toApiErrorMessage(searchError, t("search.error")));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [debounced, reloadKey, role, t]);

  const localized = (en: string, bn: string) => {
    return isBangla ? bn || en : en || bn;
  };

  const difficultyLabel = (difficulty: string) => {
    return DIFFICULTY_KEYS.has(difficulty)
      ? t(`questions.${difficulty as "easy" | "medium" | "hard"}`)
      : difficulty;
  };

  const totalCount = result ? Object.values(result.meta.counts).reduce((sum, count) => sum + count, 0) : 0;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const openExam = (sessionId: string) => {
    router.push({
      pathname: "/exam/[sessionId]",
      params: { sessionId, owned: "1" },
    });
  };

  if (isPending) {
    return (
      <Screen>
        <AppHeader title={t("search.title")} onBack={goBack} />
        <EmptyState icon="search-outline" title={t("common.loading")} />
      </Screen>
    );
  }

  if (!signedIn) {
    return (
      <Screen>
        <AppHeader title={t("search.title")} onBack={goBack} />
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

  const studentResult = !isAdmin ? (result as StudentSearchResult | null) : null;
  const adminResult = isAdmin ? (result as AdminSearchResult | null) : null;

  const hasAnyStudentResult = Boolean(
    studentResult &&
      (studentResult.data.questions.length > 0 ||
        studentResult.data.subjects.length > 0 ||
        studentResult.data.chapters.length > 0 ||
        studentResult.data.exams.length > 0 ||
        studentResult.data.notifications.length > 0),
  );
  const hasAnyAdminResult = Boolean(
    adminResult &&
      (adminResult.data.questions.length > 0 ||
        adminResult.data.subjects.length > 0 ||
        adminResult.data.chapters.length > 0 ||
        adminResult.data.students.length > 0),
  );
  const hasResults = isAdmin ? hasAnyAdminResult : hasAnyStudentResult;

  return (
    <Screen>
      <AppHeader title={t("search.title")} onBack={goBack} />

      <TextField
        value={query}
        onChangeText={setQuery}
        placeholder={t("search.placeholder")}
        icon="search-outline"
        autoFocus
        autoCorrect={false}
        autoCapitalize="none"
        maxLength={100}
        returnKeyType="search"
        hint={debounced.length < 2 ? t("search.hint") : undefined}
      />

      {loading && debounced.length >= 2 ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      ) : null}

      {error && debounced.length >= 2 ? (
        <ErrorState
          message={error}
          retryLabel={t("common.retry")}
          onRetry={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        />
      ) : null}

      {debounced.length >= 2 && result && !loading && !error ? (
        <Text style={[styles.summary, { color: colors.textMuted }]}>
          {t("search.resultsFor", { query: debounced })} ·{" "}
          {formatNumber(totalCount, language)} {t("search.title")}
        </Text>
      ) : null}

      {debounced.length >= 2 && result && !loading && !error && !hasResults ? (
        <EmptyState icon="search-outline" title={t("search.noResults")} />
      ) : null}

      {studentResult && studentResult.data.questions.length > 0 ? (
        <View style={styles.group}>
          <Text style={[styles.groupTitle, { color: colors.text }]}>
            {t("search.questions")} ({formatNumber(studentResult.data.questions.length, language)})
          </Text>
          {studentResult.data.questions.map((item) => (
            <Card key={item.id} style={{ gap: 8 }}>
              <Text style={[styles.itemTitle, { color: colors.text }]}>{item.question}</Text>
              <View style={styles.badgeWrap}>
                <Badge label={item.subjectName} tone="primary" />
                {item.chapterName ? <Badge label={item.chapterName} tone="neutral" /> : null}
                <Badge label={difficultyLabel(item.difficulty)} tone="accent" />
                <Badge label={t("questions.marks", { count: item.marks })} tone="neutral" />
              </View>
            </Card>
          ))}
        </View>
      ) : null}

      {studentResult && studentResult.data.subjects.length > 0 ? (
        <View style={styles.group}>
          <Text style={[styles.groupTitle, { color: colors.text }]}>
            {t("search.subjects")}
          </Text>
          {studentResult.data.subjects.map((item) => (
            <Card key={item.id} style={styles.rowCard}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{item.name}</Text>
                <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                  {item.className} · {item.code}
                </Text>
              </View>
              <Badge
                label={`${formatNumber(item.questionCount, language)} ${t("questions.count")}`}
                tone="primary"
              />
            </Card>
          ))}
        </View>
      ) : null}

      {studentResult && studentResult.data.chapters.length > 0 ? (
        <View style={styles.group}>
          <Text style={[styles.groupTitle, { color: colors.text }]}>
            {t("search.chapters")}
          </Text>
          {studentResult.data.chapters.map((item) => (
            <Card key={item.id} style={styles.rowCard}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{item.name}</Text>
                <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                  {item.subjectName} · {item.className}
                </Text>
              </View>
              <Badge
                label={`${formatNumber(item.questionCount, language)} ${t("questions.count")}`}
                tone="neutral"
              />
            </Card>
          ))}
        </View>
      ) : null}

      {studentResult && studentResult.data.exams.length > 0 ? (
        <View style={styles.group}>
          <Text style={[styles.groupTitle, { color: colors.text }]}>
            {t("search.exams")}
          </Text>
          {studentResult.data.exams.map((item) => (
            <Card
              key={item.sessionId}
              onPress={() => openExam(item.sessionId)}
              style={styles.rowCard}
              accessibilityLabel={t("exam.resultTitle")}
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                  {item.subjectName || item.chapterNames[0] || t("exam.title")}
                </Text>
                <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                  {formatDate(item.submittedAt, language)} · {item.correctCount}/{item.totalCount}{" "}
                  {t("exam.correct")}
                </Text>
              </View>
              <Badge label={formatPercent(item.percent)} tone="success" />
            </Card>
          ))}
        </View>
      ) : null}

      {studentResult && studentResult.data.notifications.length > 0 ? (
        <View style={styles.group}>
          <Text style={[styles.groupTitle, { color: colors.text }]}>
            {t("search.notifications")}
          </Text>
          {studentResult.data.notifications.map((item) => (
            <Card key={item.id} style={{ gap: 5 }}>
              <View style={styles.rowCard}>
                <Text style={[styles.itemTitle, { color: colors.text, flex: 1 }]}>
                  {localized(item.title.en, item.title.bn)}
                </Text>
                {!item.read ? <Badge label={t("notifications.unread")} tone="primary" /> : null}
              </View>
              <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                {localized(item.body.en, item.body.bn)}
              </Text>
              <Text style={[styles.itemMeta, { color: colors.textFaint }]}>
                {formatDate(item.createdAt, language)}
              </Text>
            </Card>
          ))}
        </View>
      ) : null}

      {adminResult && adminResult.data.questions.length > 0 ? (
        <View style={styles.group}>
          <Text style={[styles.groupTitle, { color: colors.text }]}>
            {t("search.questions")} ({formatNumber(adminResult.data.questions.length, language)})
          </Text>
          {adminResult.data.questions.map((item) => (
            <Card key={item.id} style={{ gap: 8 }}>
              <Text style={[styles.itemTitle, { color: colors.text }]}>{item.question}</Text>
              <View style={styles.badgeWrap}>
                <Badge label={item.subjectName} tone="primary" />
                <Badge label={item.className} tone="neutral" />
                <Badge label={difficultyLabel(item.difficulty)} tone="accent" />
                <Badge label={item.status} tone="neutral" />
              </View>
            </Card>
          ))}
        </View>
      ) : null}

      {adminResult && adminResult.data.subjects.length > 0 ? (
        <View style={styles.group}>
          <Text style={[styles.groupTitle, { color: colors.text }]}>{t("search.subjects")}</Text>
          {adminResult.data.subjects.map((item) => (
            <Card key={item.id} style={styles.rowCard}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{item.name}</Text>
                <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                  {item.className} · {item.code}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      ) : null}

      {adminResult && adminResult.data.chapters.length > 0 ? (
        <View style={styles.group}>
          <Text style={[styles.groupTitle, { color: colors.text }]}>{t("search.chapters")}</Text>
          {adminResult.data.chapters.map((item) => (
            <Card key={item.id} style={styles.rowCard}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{item.name}</Text>
                <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                  {item.subjectName} · {item.className}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      ) : null}

      {adminResult && adminResult.data.students.length > 0 ? (
        <View style={styles.group}>
          <Text style={[styles.groupTitle, { color: colors.text }]}>{t("search.students")}</Text>
          {adminResult.data.students.map((item) => (
            <Card key={item.id} style={styles.rowCard}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{item.name}</Text>
                <Text style={[styles.itemMeta, { color: colors.textMuted }]}>{item.email}</Text>
              </View>
              <Badge label={t("common.student")} tone="primary" />
            </Card>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loadingRow: {
    alignItems: "center",
    paddingVertical: 4,
  },
  summary: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  group: {
    gap: 9,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
    marginTop: 2,
  },
  itemTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
  },
  itemMeta: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  badgeWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});
