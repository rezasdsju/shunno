import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { AppHeader } from "@/components/ui/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { TextField } from "@/components/ui/text-field";
import { useI18n } from "@/i18n/i18n-provider";
import { useTheme } from "@/theme/theme-provider";
import { fetchPracticeOptions, fetchPublicQuestions } from "@/lib/api/public";
import type { Difficulty, PaginationMeta, PracticeOptions, PublicQuestion } from "@/lib/api/types";
import { formatNumber } from "@/lib/format";

const PAGE_SIZE = 10;

const DIFFICULTY_TONE: Record<Difficulty, "success" | "warning" | "danger"> = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

export default function QuestionsScreen() {
  const { t, language } = useI18n();
  const { colors, radii } = useTheme();

  const [options, setOptions] = useState<PracticeOptions>({ subjects: [], chapters: [] });
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [page, setPage] = useState(1);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPracticeOptions()
      .then((result) => {
        if (active) {
          setOptions(result);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetchPublicQuestions(
      {
        page,
        limit: PAGE_SIZE,
        q: debouncedQuery || undefined,
        subjectId: subjectId || undefined,
        chapterId: chapterId || undefined,
        difficulty: (difficulty || undefined) as Difficulty | undefined,
      },
      { signal: controller.signal },
    )
      .then((result) => {
        if (!active) {
          return;
        }
        setQuestions(result.data);
        setMeta(result.meta);
        setError(null);
      })
      .catch((fetchError: unknown) => {
        if (!active) {
          return;
        }
        if (fetchError instanceof Error && fetchError.name === "AbortError") {
          return;
        }
        setError(t("questions.loadError"));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [chapterId, debouncedQuery, difficulty, page, refreshKey, subjectId, t]);

  const subjectOptions = useMemo<SelectOption[]>(
    () => options.subjects.map((subject) => ({ value: subject.id, label: subject.name })),
    [options.subjects],
  );

  const chapterOptions = useMemo<SelectOption[]>(() => {
    const chapters = subjectId
      ? options.chapters.filter((chapter) => chapter.subjectId === subjectId)
      : options.chapters;
    return chapters.map((chapter) => ({
      value: chapter.id,
      label: chapter.name,
      subtitle: chapter.subjectName,
    }));
  }, [options.chapters, subjectId]);

  const difficultyOptions = useMemo<SelectOption[]>(
    () => [
      { value: "easy", label: t("questions.easy") },
      { value: "medium", label: t("questions.medium") },
      { value: "hard", label: t("questions.hard") },
    ],
    [t],
  );

  const hasActiveFilters = Boolean(debouncedQuery || subjectId || chapterId || difficulty);

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setSubjectId("");
    setChapterId("");
    setDifficulty("");
    setPage(1);
  };

  const refresh = useCallback(() => {
    setRefreshing(true);
    setRefreshKey((key) => key + 1);
  }, []);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <AppHeader title={t("questions.title")} subtitle={t("questions.subtitle")} showBack={false} />

      <TextField
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder={t("questions.searchPlaceholder")}
        icon="search-outline"
        autoCorrect={false}
        returnKeyType="search"
      />

      <Card style={styles.filtersCard}>
        <View style={styles.filtersRow}>
          <View style={styles.filterCol}>
            <SelectField
              label={t("questions.filterSubject")}
              value={subjectId}
              options={subjectOptions}
              placeholder={t("questions.allSubjects")}
              modalTitle={t("questions.filterSubject")}
              allowClear
              clearLabel={t("questions.allSubjects")}
              onChange={(next) => {
                setSubjectId(next);
                setChapterId("");
                setPage(1);
              }}
            />
          </View>
          <View style={styles.filterCol}>
            <SelectField
              label={t("questions.filterChapter")}
              value={chapterId}
              options={chapterOptions}
              placeholder={t("questions.allChapters")}
              modalTitle={t("questions.filterChapter")}
              allowClear
              clearLabel={t("questions.allChapters")}
              onChange={(next) => {
                setChapterId(next);
                setPage(1);
              }}
            />
          </View>
        </View>
        <SelectField
          label={t("questions.filterDifficulty")}
          value={difficulty}
          options={difficultyOptions}
          placeholder={t("questions.allDifficulties")}
          modalTitle={t("questions.filterDifficulty")}
          allowClear
          clearLabel={t("questions.allDifficulties")}
          onChange={(next) => {
            setDifficulty(next);
            setPage(1);
          }}
        />
        {hasActiveFilters ? (
          <Button
            label={t("questions.reset")}
            onPress={resetFilters}
            variant="ghost"
            size="sm"
            icon="close-circle-outline"
          />
        ) : null}
      </Card>

      <View style={styles.metaRow}>
        <Text style={[styles.metaText, { color: colors.textMuted }]}>
          {meta ? `${formatNumber(meta.total, language)} ${t("questions.count")}` : t("common.loading")}
        </Text>
        {loading && questions.length > 0 ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        {meta && meta.totalPages > 0 ? (
          <Text style={[styles.metaText, { color: colors.textFaint }]}>
            {t("questions.pageOf", { page: meta.page, total: meta.totalPages })}
          </Text>
        ) : null}
      </View>

      {loading && questions.length === 0 ? (
        <LoadingState label={t("common.loading")} />
      ) : error && questions.length === 0 ? (
        <ErrorState message={error} retryLabel={t("common.retry")} onRetry={() => {
            setLoading(true);
            setRefreshKey((k) => k + 1);
          }} />
      ) : questions.length === 0 ? (
        <EmptyState
          icon="help-circle-outline"
          title={t("questions.empty")}
          actionLabel={hasActiveFilters ? t("questions.reset") : undefined}
          onAction={hasActiveFilters ? resetFilters : undefined}
        />
      ) : (
        <View style={{ gap: 12 }}>
          {error ? (
            <Text style={[styles.inlineError, { color: colors.danger }]}>{error}</Text>
          ) : null}
          {questions.map((question, index) => (
            <Card key={question.id} style={{ gap: 11 }}>
              <View style={styles.cardTop}>
                <View style={styles.badgeWrap}>
                  <Badge label={question.subjectName} tone="neutral" />
                  {question.chapterName ? <Badge label={question.chapterName} tone="neutral" /> : null}
                  {(question.examSources ?? []).map((source, sourceIndex) => (
                    <Badge key={`${source}-${sourceIndex}`} label={source} tone="success" />
                  ))}
                  <Badge label={t("questions.marks", { count: question.marks })} tone="neutral" />
                </View>
                <Badge
                  label={t(`questions.${question.difficulty}`)}
                  tone={DIFFICULTY_TONE[question.difficulty] ?? "neutral"}
                />
              </View>
              <Text style={[styles.questionText, { color: colors.text }]}>
                {(meta ? (meta.page - 1) * PAGE_SIZE : 0) + index + 1}. {question.question}
              </Text>
              <View style={{ gap: 7 }}>
                {question.options.map((option, optionIndex) => (
                  <View
                    key={`${question.id}-${optionIndex}`}
                    style={[
                      styles.optionRow,
                      { backgroundColor: colors.inputBackground, borderRadius: radii.sm },
                    ]}
                  >
                    <Text style={[styles.optionLetter, { color: colors.primary }]}>
                      {String.fromCharCode(65 + optionIndex)}.
                    </Text>
                    <Text style={[styles.optionText, { color: colors.textMuted }]}>{option}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.cardBottom}>
                <Text style={[styles.metaText, { color: colors.textFaint }]}>
                  {t("questions.marks", { count: question.marks })}
                </Text>
                <Text style={[styles.metaText, { color: colors.textFaint }]} numberOfLines={1}>
                  {question.className}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      )}

      {meta && meta.totalPages > 1 ? (
        <View style={styles.pager}>
          <Button
            label={t("common.previous")}
            icon="chevron-back"
            variant="secondary"
            size="sm"
            disabled={!meta.hasPreviousPage || loading}
            onPress={() => setPage((current) => Math.max(1, current - 1))}
            style={{ flex: 1 }}
          />
          <Button
            label={t("common.next")}
            iconRight="chevron-forward"
            variant="secondary"
            size="sm"
            disabled={!meta.hasNextPage || loading}
            onPress={() => setPage((current) => current + 1)}
            style={{ flex: 1 }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filtersCard: {
    gap: 12,
    padding: 14,
  },
  filtersRow: {
    flexDirection: "row",
    gap: 10,
  },
  filterCol: {
    flex: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    minHeight: 20,
  },
  metaText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  inlineError: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  badgeWrap: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  questionText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "700",
  },
  optionRow: {
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  optionLetter: {
    fontSize: 13,
    fontWeight: "800",
    width: 20,
  },
  optionText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
  },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  pager: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 2,
  },
});
