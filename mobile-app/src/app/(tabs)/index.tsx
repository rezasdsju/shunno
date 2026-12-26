import { useCallback, useEffect, useState } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useAnimatedValue,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { SectionTitle } from "@/components/ui/section-title";
import { Avatar } from "@/components/ui/avatar";
import { LoadingState } from "@/components/ui/states";
import { useI18n } from "@/i18n/i18n-provider";
import { useToast } from "@/providers/toast-provider";
import { useTheme } from "@/theme/theme-provider";
import { useAppSession } from "@/lib/session";
import { fetchInstantExamSuggestions } from "@/lib/api/public";
import { fetchAdminOverview, fetchProfile, fetchStudentExamStats } from "@/lib/api/authed";
import type { AdminOverview, InstantExamSuggestion, StudentExamStats } from "@/lib/api/types";
import { formatDate, formatNumber, formatPercent } from "@/lib/format";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

function HeaderIcon({ icon, onPress, label }: { icon: IconName; onPress: () => void; label: string }) {
  const { colors, radii } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.headerIcon,
        {
          backgroundColor: pressed ? colors.primarySoft : colors.inputBackground,
          borderColor: colors.border,
          borderRadius: radii.md,
        },
      ]}
    >
      <Ionicons name={icon} size={20} color={colors.text} />
    </Pressable>
  );
}

function FeatureCard({
  icon,
  title,
  description,
  onPress,
}: {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
}) {
  const { colors, radii } = useTheme();
  return (
    <Card onPress={onPress} style={styles.featureCard} accessibilityLabel={title}>
      <View style={[styles.featureIcon, { backgroundColor: colors.primarySoft, borderRadius: radii.md }]}>
        <Ionicons name={icon} size={21} color={colors.primary} />
      </View>
      <Text style={[styles.featureTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.featureDesc, { color: colors.textMuted }]}>{description}</Text>
    </Card>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { t, language, isBangla, toggleLanguage } = useI18n();
  const { showToast } = useToast();
  const { colors, radii, spacing } = useTheme();
  const { user, role, isPending } = useAppSession();
  const signedIn = Boolean(user);
  const isAdmin = signedIn && role === "admin";
  const isStudent = signedIn && role === "student";

  const [suggestions, setSuggestions] = useState<InstantExamSuggestion[]>([]);
  const [stats, setStats] = useState<StudentExamStats | null>(null);
  const [adminOverview, setAdminOverview] = useState<AdminOverview | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [suggestionsError, setSuggestionsError] = useState<string | null>(null);

  const fade = useAnimatedValue(0);

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 420,
      useNativeDriver: true,
    }).start();
  }, [fade]);

  useFocusEffect(
    useCallback(() => {
      void refreshKey;
      let active = true;
      async function load() {
        try {
          let classId: string | undefined;
          if (signedIn) {
            try {
              const profile = await fetchProfile();
              classId = profile.classId ?? undefined;
            } catch {
              // Suggestions still work for an anonymous/unknown class.
            }
          }
          const [suggestionsResult, statsResult, overviewResult] = await Promise.allSettled([
            fetchInstantExamSuggestions(classId ? { classId } : {}),
            isStudent ? fetchStudentExamStats() : Promise.resolve(null),
            isAdmin ? fetchAdminOverview() : Promise.resolve(null),
          ]);
          if (!active) {
            return;
          }
          if (suggestionsResult.status === "fulfilled") {
            setSuggestions(suggestionsResult.value.suggestions);
            setSuggestionsError(null);
          } else {
            setSuggestions([]);
            setSuggestionsError(t("home.noSuggestions"));
          }
          setStats(statsResult.status === "fulfilled" ? statsResult.value : null);
          setAdminOverview(overviewResult.status === "fulfilled" ? overviewResult.value : null);
        } finally {
          if (active) {
            setInitialLoading(false);
            setRefreshing(false);
          }
        }
      }
      void load();
      return () => {
        active = false;
      };
    }, [isAdmin, isStudent, refreshKey, signedIn, t]),
  );

  const refresh = () => {
    setRefreshing(true);
    setRefreshKey((key) => key + 1);
  };

  const goProtected = (path: "/profile" | "/notifications" | "/search" | "/admin") => {
    if (!signedIn) {
      router.push("/auth/login");
      return;
    }
    router.push(path);
  };

  const handleLanguage = () => {
    toggleLanguage();
    showToast(isBangla ? "Language: English" : "ভাষা: বাংলা", "info");
  };

  if (isPending && initialLoading) {
    return (
      <Screen scroll={false}>
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  const statCards = stats
    ? [
        { label: t("home.statExams"), value: formatNumber(stats.overview.examsTaken, language) },
        { label: t("home.statAverage"), value: formatPercent(stats.overview.averagePercent) },
        { label: t("home.statAccuracy"), value: formatPercent(stats.overview.accuracyPercent) },
        {
          label: t("home.statRank"),
          value:
            stats.ranking.rank !== null
              ? `#${formatNumber(stats.ranking.rank, language)}`
              : t("home.unranked"),
        },
      ]
    : [];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={[styles.brandMark, { backgroundColor: colors.primaryDeep, borderRadius: radii.md }]}>
            <Ionicons name="book" size={19} color="#ffffff" />
          </View>
          <View>
            <Text style={[styles.brandName, { color: colors.text }]}>{t("common.appName")}</Text>
            <Text style={[styles.brandTagline, { color: colors.textFaint }]} numberOfLines={1}>
              {t("common.tagline")}
            </Text>
          </View>
        </View>
        <View style={styles.topActions}>
          <HeaderIcon
            icon="language-outline"
            label={t("common.language")}
            onPress={handleLanguage}
          />
          <HeaderIcon
            icon="search-outline"
            label={t("common.search")}
            onPress={() => goProtected("/search")}
          />
          <HeaderIcon
            icon="notifications-outline"
            label={t("common.notifications")}
            onPress={() => goProtected("/notifications")}
          />
        </View>
      </View>

      <Animated.View
        style={{
          opacity: fade,
          transform: [
            { translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
          ],
        }}
      >
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { borderRadius: radii.xl }]}
        >
          <View pointerEvents="none" style={styles.heroOrbOne} />
          <View pointerEvents="none" style={styles.heroOrbTwo} />
          <View style={styles.heroTopRow}>
            <Badge label={t("home.heroBadge")} tone="primary" />
            {signedIn ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("common.profile")}
                onPress={() => router.push("/profile")}
                style={styles.heroUser}
              >
                <Avatar name={user?.name} uri={user?.image} size={36} />
              </Pressable>
            ) : null}
          </View>
          <Text style={styles.heroTitle}>{t("home.heroTitle")}</Text>
          <Text style={styles.heroSubtitle}>{t("home.heroSubtitle")}</Text>
          <View style={styles.heroActions}>
            <Button
              label={t("home.ctaQuestions")}
              icon="library-outline"
              onPress={() => router.push("/questions")}
              size="md"
            />
            <Button
              label={t("home.ctaPractice")}
              icon="create-outline"
              variant="outline"
              onPress={() => router.push("/practice")}
              size="md"
            />
          </View>
        </LinearGradient>
      </Animated.View>

      {!signedIn ? (
        <Card style={{ gap: 12, borderColor: colors.primarySoft }}>
          <View style={styles.rowBetween}>
            <View style={styles.guestIconWrap}>
              <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>{t("home.guestTitle")}</Text>
              <Text style={[styles.cardDesc, { color: colors.textMuted }]}>{t("home.guestDesc")}</Text>
            </View>
          </View>
          <View style={styles.inlineActions}>
            <Button
              label={t("common.signIn")}
              onPress={() => router.push("/auth/login")}
              icon="log-in-outline"
              style={{ flex: 1 }}
            />
            <Button
              label={t("common.register")}
              onPress={() => router.push("/auth/register")}
              variant="secondary"
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      ) : null}

      {isStudent && statCards.length > 0 ? (
        <View style={styles.statsGrid}>
          {statCards.map((item) => (
            <Card key={item.label} style={[styles.statCard, { borderRadius: radii.lg }]}>
              <Text style={[styles.statValue, { color: colors.text }]}>{item.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>{item.label}</Text>
            </Card>
          ))}
        </View>
      ) : null}

      {isAdmin && adminOverview ? (
        <Card onPress={() => router.push("/admin")} style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <View style={styles.guestIconWrap}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
            </View>
            <Badge label={t("common.admin")} tone="accent" />
          </View>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t("home.featureAdminTitle")}</Text>
          <Text style={[styles.cardDesc, { color: colors.textMuted }]}>{t("home.featureAdminDesc")}</Text>
          <View style={styles.adminQuickRow}>
            <View style={styles.adminQuickItem}>
              <Text style={[styles.adminQuickValue, { color: colors.text }]}>
                {formatNumber(adminOverview.counts.questions.total, language)}
              </Text>
              <Text style={[styles.adminQuickLabel, { color: colors.textFaint }]}>{t("admin.totalQuestions")}</Text>
            </View>
            <View style={styles.adminQuickItem}>
              <Text style={[styles.adminQuickValue, { color: colors.text }]}>
                {formatNumber(adminOverview.counts.students, language)}
              </Text>
              <Text style={[styles.adminQuickLabel, { color: colors.textFaint }]}>{t("admin.students")}</Text>
            </View>
            <View style={styles.adminQuickItem}>
              <Text style={[styles.adminQuickValue, { color: colors.text }]}>
                {formatNumber(adminOverview.counts.examSessions.submitted, language)}
              </Text>
              <Text style={[styles.adminQuickLabel, { color: colors.textFaint }]}>{t("admin.examsSubmitted")}</Text>
            </View>
          </View>
        </Card>
      ) : null}

      <View style={styles.section}>
        <SectionTitle
          title={t("home.suggestionsTitle")}
          subtitle={t("home.suggestionsDesc")}
        />
        {initialLoading ? (
          <LoadingState label={t("common.loading")} />
        ) : suggestions.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionRow}
          >
            {suggestions.map((item) => (
              <Card
                key={item.chapterId}
                elevated
                style={[styles.suggestionCard, { borderRadius: radii.xl }]}
                onPress={() =>
                  router.push({
                    pathname: "/exams",
                    params: {
                      chapterId: item.chapterId,
                      subjectId: item.subjectId,
                      recommendedCount: item.recommendedCount,
                      stamp: Date.now(),
                    },
                  })
                }
              >
                <View style={styles.suggestionTop}>
                  <Badge label={item.subjectName} tone="primary" />
                  <Badge label={t("home.recommended")} tone="success" />
                </View>
                <Text style={[styles.suggestionTitle, { color: colors.text }]} numberOfLines={2}>
                  {item.chapterName}
                </Text>
                <Text style={[styles.suggestionMeta, { color: colors.textMuted }]}>
                  {item.className} · {formatNumber(item.questionCount, language)} {t("home.questionsAvailable")}
                </Text>
                <View style={styles.suggestionFooter}>
                  <Text style={[styles.suggestionCount, { color: colors.primary }]}>
                    {formatNumber(item.recommendedCount, language)} {t("exams.questionCount")}
                  </Text>
                  <View style={[styles.arrowCircle, { backgroundColor: colors.primarySoft }]}>
                    <Ionicons name="arrow-forward" size={16} color={colors.primary} />
                  </View>
                </View>
              </Card>
            ))}
          </ScrollView>
        ) : (
          <Card>
            <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
              {suggestionsError ?? t("home.noSuggestions")}
            </Text>
          </Card>
        )}
      </View>

      {isStudent && stats ? (
        <View style={styles.section}>
          <SectionTitle title={t("home.recentAttempts")} />
          {stats.recentAttempts.length === 0 ? (
            <Card>
              <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
                {t("home.noRecentAttempts")}
              </Text>
            </Card>
          ) : (
            <View style={{ gap: 10 }}>
              {stats.recentAttempts.slice(0, 3).map((attempt) => (
                <Card key={attempt.sessionId} style={styles.attemptCard}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.attemptTitle, { color: colors.text }]} numberOfLines={1}>
                      {attempt.subjectName || attempt.chapterNames[0] || t("exam.title")}
                    </Text>
                    <Text style={[styles.attemptMeta, { color: colors.textMuted }]}>
                      {formatDate(attempt.submittedAt, language)} · {attempt.correctCount}/{attempt.totalCount}{" "}
                      {t("exam.correct")}
                    </Text>
                  </View>
                  <View style={[styles.percentPill, { backgroundColor: colors.primarySoft, borderRadius: radii.pill }]}>
                    <Text style={[styles.percentText, { color: colors.primary }]}>
                      {formatPercent(attempt.percent)}
                    </Text>
                  </View>
                </Card>
              ))}
            </View>
          )}
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionTitle title={t("home.exploreTitle")} />
        <View style={styles.featureGrid}>
          <FeatureCard
            icon="library-outline"
            title={t("home.featureBankTitle")}
            description={t("home.featureBankDesc")}
            onPress={() => router.push("/questions")}
          />
          <FeatureCard
            icon="create-outline"
            title={t("home.featurePracticeTitle")}
            description={t("home.featurePracticeDesc")}
            onPress={() => router.push("/practice")}
          />
          <FeatureCard
            icon="timer-outline"
            title={t("home.featureExamTitle")}
            description={t("home.featureExamDesc")}
            onPress={() => router.push("/exams")}
          />
          <FeatureCard
            icon="document-text-outline"
            title={t("home.featureNotesTitle")}
            description={t("home.featureNotesDesc")}
            onPress={() => router.push("/library")}
          />
          <FeatureCard
            icon="sparkles-outline"
            title={t("home.featureAiTitle")}
            description={t("home.featureAiDesc")}
            onPress={() => router.push("/ai")}
          />
          <FeatureCard
            icon={isAdmin ? "shield-checkmark-outline" : "person-circle-outline"}
            title={isAdmin ? t("home.featureAdminTitle") : t("common.profile")}
            description={
              isAdmin ? t("home.featureAdminDesc") : t("profile.subtitle")
            }
            onPress={() => (isAdmin ? router.push("/admin") : goProtected("/profile"))}
          />
        </View>
      </View>

      <View style={[styles.footerNote, { paddingBottom: spacing.md }]}>
        <Text style={[styles.footerText, { color: colors.textFaint }]}>
          {t("common.appName")} · {t("common.tagline")}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingTop: 8,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
  },
  brandMark: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  brandTagline: {
    fontSize: 10.5,
    marginTop: 1,
    maxWidth: 190,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  headerIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  hero: {
    padding: 20,
    gap: 12,
    overflow: "hidden",
  },
  heroOrbOne: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "rgba(129,140,248,0.22)",
    top: -70,
    right: -50,
  },
  heroOrbTwo: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    bottom: -60,
    left: -30,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroUser: {
    borderRadius: 12,
  },
  heroTitle: {
    color: "#ffffff",
    fontSize: 27,
    lineHeight: 34,
    fontWeight: "900",
    letterSpacing: -0.7,
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 14,
    lineHeight: 21,
  },
  heroActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 4,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  guestIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(99,102,241,0.14)",
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: "800",
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },
  inlineActions: {
    flexDirection: "row",
    gap: 10,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  statCard: {
    width: "48.5%",
    paddingVertical: 16,
    gap: 5,
  },
  statValue: {
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  adminQuickRow: {
    flexDirection: "row",
    gap: 12,
  },
  adminQuickItem: {
    flex: 1,
    gap: 2,
  },
  adminQuickValue: {
    fontSize: 19,
    fontWeight: "900",
  },
  adminQuickLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  section: {
    gap: 12,
  },
  suggestionRow: {
    gap: 12,
    paddingRight: 6,
    paddingVertical: 2,
  },
  suggestionCard: {
    width: 256,
    gap: 10,
  },
  suggestionTop: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  suggestionTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "800",
  },
  suggestionMeta: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  suggestionFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  suggestionCount: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  attemptCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
  },
  attemptTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  attemptMeta: {
    fontSize: 12,
  },
  percentPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  percentText: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  featureGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  featureCard: {
    width: "48.5%",
    gap: 8,
    minHeight: 148,
  },
  featureIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  featureDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  footerNote: {
    alignItems: "center",
    paddingTop: 6,
  },
  footerText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
});
