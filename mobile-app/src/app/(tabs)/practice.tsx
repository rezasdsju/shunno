import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AnswerOption, type AnswerVisualState } from "@/components/ui/answer-option";
import { AppHeader } from "@/components/ui/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { SectionTitle } from "@/components/ui/section-title";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useI18n } from "@/i18n/i18n-provider";
import { useToast } from "@/providers/toast-provider";
import { useTheme } from "@/theme/theme-provider";
import {
  fetchPracticeOptions,
  fetchPracticeQuestions,
  submitPracticeAnswer,
} from "@/lib/api/public";
import type {
  PracticeAnswerReview,
  PracticeOptions,
  PracticeQuestionMeta,
  PublicQuestion,
} from "@/lib/api/types";
import { formatNumber } from "@/lib/format";

export default function PracticeScreen() {
  const { t, language } = useI18n();
  const { showToast } = useToast();
  const { colors, radii } = useTheme();

  const [options, setOptions] = useState<PracticeOptions | null>(null);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [optionsRefreshKey, setOptionsRefreshKey] = useState(0);

  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");

  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [meta, setMeta] = useState<PracticeQuestionMeta | null>(null);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Record<string, number[]>>({});
  const [reviews, setReviews] = useState<Record<string, PracticeAnswerReview>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({});

  // Load practice options when the screen mounts or the user retries.
  useEffect(() => {
    let cancelled = false;
    fetchPracticeOptions()
      .then((result) => {
        if (!cancelled) {
          setOptions(result);
          setOptionsError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOptionsError(t("practice.loadError"));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setOptionsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [optionsRefreshKey, t]);

  const subjectOptions = useMemo<SelectOption[]>(
    () =>
      (options?.subjects ?? []).map((subject) => ({
        value: subject.id,
        label: subject.name,
        subtitle: `${subject.className} · ${formatNumber(subject.questionCount, language)} ${t("questions.count")}`,
      })),
    [language, options, t],
  );

  const chapterOptions = useMemo<SelectOption[]>(() => {
    if (!subjectId) {
      return [];
    }
    return (options?.chapters ?? [])
      .filter((chapter) => chapter.subjectId === subjectId)
      .map((chapter) => ({
        value: chapter.id,
        label: chapter.name,
        subtitle: `${formatNumber(chapter.questionCount, language)} ${t("questions.count")}`,
      }));
  }, [language, options, subjectId, t]);

  const startSession = async () => {
    if (!subjectId) {
      setSessionError(t("practice.choosePrompt"));
      return;
    }
    setLoadingQuestions(true);
    setSessionError(null);
    try {
      const page = await fetchPracticeQuestions({
        subjectId,
        chapterId: chapterId || undefined,
        limit: 10,
      });
      setQuestions(page.questions);
      setMeta(page.meta);
      setSelected({});
      setReviews({});
      setAnswerErrors({});
      setStarted(true);
    } catch {
      setSessionError(t("practice.loadError"));
    } finally {
      setLoadingQuestions(false);
    }
  };

  const loadMore = async () => {
    if (loadingMore || !subjectId || !meta?.hasMore) {
      return;
    }
    setLoadingMore(true);
    try {
      const page = await fetchPracticeQuestions({
        subjectId,
        chapterId: chapterId || undefined,
        limit: 10,
        exclude: questions.map((question) => question.id).join(","),
      });
      setQuestions((current) => {
        const known = new Set(current.map((question) => question.id));
        return [...current, ...page.questions.filter((question) => !known.has(question.id))];
      });
      setMeta(page.meta);
    } catch {
      showToast(t("practice.loadError"), "error");
    } finally {
      setLoadingMore(false);
    }
  };

  const toggleOption = (question: PublicQuestion, optionIndex: number) => {
    if (reviews[question.id]) {
      return;
    }
    const multiple = question.type === "multiple_choice";
    setSelected((current) => {
      const existing = current[question.id] ?? [];
      if (multiple) {
        return {
          ...current,
          [question.id]: existing.includes(optionIndex)
            ? existing.filter((index) => index !== optionIndex)
            : [...existing, optionIndex].sort((a, b) => a - b),
        };
      }
      return { ...current, [question.id]: [optionIndex] };
    });
    setAnswerErrors((current) => ({ ...current, [question.id]: "" }));
  };

  const submitAnswer = async (question: PublicQuestion) => {
    const chosen = selected[question.id] ?? [];
    if (chosen.length === 0) {
      setAnswerErrors((current) => ({ ...current, [question.id]: t("practice.noAnswer") }));
      return;
    }
    if (submittingId) {
      return;
    }
    setSubmittingId(question.id);
    setAnswerErrors((current) => ({ ...current, [question.id]: "" }));
    try {
      const review = await submitPracticeAnswer(question.id, chosen);
      setReviews((current) => ({ ...current, [question.id]: review }));
    } catch {
      setAnswerErrors((current) => ({ ...current, [question.id]: t("practice.answerError") }));
    } finally {
      setSubmittingId(null);
    }
  };

  const visualState = (
    question: PublicQuestion,
    optionIndex: number,
  ): AnswerVisualState => {
    const review = reviews[question.id];
    const chosen = selected[question.id] ?? [];
    if (!review) {
      return chosen.includes(optionIndex) ? "selected" : "default";
    }
    if (review.correctIndexes.includes(optionIndex)) {
      return "correct";
    }
    if (chosen.includes(optionIndex)) {
      return "incorrect";
    }
    return "default";
  };

  return (
    <Screen>
      <AppHeader title={t("practice.title")} subtitle={t("practice.subtitle")} showBack={false} />

      {optionsLoading && !options ? (
        <LoadingState label={t("common.loading")} />
      ) : optionsError && !options ? (
        <ErrorState
          message={optionsError}
          retryLabel={t("common.retry")}
          onRetry={() => {
            setOptionsLoading(true);
            setOptionsRefreshKey((key) => key + 1);
          }}
        />
      ) : (
        <Card style={{ gap: 14 }}>
          <SelectField
            label={t("practice.subject")}
            value={subjectId}
            options={subjectOptions}
            placeholder={t("exams.selectSubject")}
            modalTitle={t("practice.subject")}
            onChange={(next) => {
              setSubjectId(next);
              setChapterId("");
              setSessionError(null);
            }}
          />
          <SelectField
            label={t("practice.chapter")}
            value={chapterId}
            options={chapterOptions}
            placeholder={t("practice.anyChapter")}
            modalTitle={t("practice.chapter")}
            allowClear
            clearLabel={t("practice.anyChapter")}
            disabled={!subjectId}
            onChange={(next) => {
              setChapterId(next);
              setSessionError(null);
            }}
          />
          {sessionError ? (
            <Text style={[styles.errorText, { color: colors.danger }]}>{sessionError}</Text>
          ) : null}
          <Button
            label={loadingQuestions ? t("common.loading") : started ? t("practice.newSet") : t("practice.start")}
            icon={started ? "refresh" : "play"}
            loading={loadingQuestions}
            onPress={() => void startSession()}
            fullWidth
            size="lg"
          />
        </Card>
      )}

      {!started ? (
        <EmptyState
          icon="create-outline"
          title={t("practice.session")}
          description={t("practice.choosePrompt")}
        />
      ) : loadingQuestions ? (
        <LoadingState label={t("common.loading")} />
      ) : questions.length === 0 ? (
        <EmptyState
          icon="file-tray-outline"
          title={t("practice.empty")}
          actionLabel={t("practice.newSet")}
          onAction={() => void startSession()}
        />
      ) : (
        <>
          <SectionTitle
            title={t("practice.session")}
            subtitle={
              meta
                ? t("practice.availableCount", {
                    count: formatNumber(meta.available, language),
                  })
                : undefined
            }
            right={<Badge label={`${questions.length}`} tone="primary" />}
          />

          {questions.map((question, index) => {
            const chosen = selected[question.id] ?? [];
            const review = reviews[question.id];
            const error = answerErrors[question.id];
            return (
              <Card key={question.id} style={{ gap: 13 }}>
                <View style={styles.questionMetaRow}>
                  <View style={styles.badgeWrap}>
                    <Badge label={`#${index + 1}`} tone="neutral" />
                    <Badge label={question.subjectName} tone="neutral" />
                    {question.chapterName ? <Badge label={question.chapterName} tone="neutral" /> : null}
                    {(question.examSources ?? []).map((source, sourceIndex) => (
                      <Badge key={`${source}-${sourceIndex}`} label={source} tone="success" />
                    ))}
                    <Badge label={t("questions.marks", { count: question.marks })} tone="neutral" />
                  </View>
                </View>
                <Text style={[styles.questionText, { color: colors.text }]}>{question.question}</Text>
                <View style={{ gap: 9 }}>
                  {question.options.map((option, optionIndex) => (
                    <AnswerOption
                      key={`${question.id}-${optionIndex}`}
                      index={optionIndex}
                      text={option}
                      state={visualState(question, optionIndex)}
                      disabled={Boolean(review) || submittingId === question.id}
                      onPress={() => toggleOption(question, optionIndex)}
                    />
                  ))}
                </View>

                {error ? (
                  <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
                ) : null}

                {!review ? (
                  <Button
                    label={submittingId === question.id ? t("practice.loadingMore") : t("practice.submit")}
                    icon="checkmark-circle-outline"
                    loading={submittingId === question.id}
                    disabled={chosen.length === 0}
                    onPress={() => void submitAnswer(question)}
                    variant="secondary"
                  />
                ) : (
                  <View
                    style={[
                      styles.reviewBox,
                      {
                        backgroundColor: review.correct ? colors.successSoft : colors.dangerSoft,
                        borderRadius: radii.md,
                        borderColor: review.correct ? colors.success : colors.danger,
                      },
                    ]}
                  >
                    <View style={styles.reviewHeader}>
                      <Ionicons
                        name={review.correct ? "checkmark-circle" : "close-circle"}
                        size={19}
                        color={review.correct ? colors.success : colors.danger}
                      />
                      <Text
                        style={[
                          styles.reviewTitle,
                          { color: review.correct ? colors.success : colors.danger },
                        ]}
                      >
                        {review.correct ? t("practice.correct") : t("practice.incorrect")}
                      </Text>
                    </View>
                    <Text style={[styles.reviewText, { color: colors.text }]}>
                      {t("practice.correctAnswer")}:{" "}
                      {review.correctIndexes
                        .map((correctIndex) => question.options[correctIndex])
                        .filter(Boolean)
                        .join(", ")}
                    </Text>
                    <View style={{ gap: 3 }}>
                      <Text style={[styles.explanationLabel, { color: colors.textMuted }]}>
                        {t("practice.explanation")}
                      </Text>
                      <Text style={[styles.reviewText, { color: colors.text }]}>
                        {review.explanation?.trim() || t("practice.noExplanation")}
                      </Text>
                    </View>
                  </View>
                )}
              </Card>
            );
          })}

          {meta ? (
            <View style={styles.footerArea}>
              {meta.hasMore ? (
                <Button
                  label={loadingMore ? t("practice.loadingMore") : t("practice.loadMore")}
                  icon="add-circle-outline"
                  variant="secondary"
                  loading={loadingMore}
                  onPress={() => void loadMore()}
                  fullWidth
                />
              ) : (
                <Text style={[styles.endText, { color: colors.textFaint }]}>
                  {t("practice.allLoaded")}
                </Text>
              )}
              {loadingMore ? <ActivityIndicator color={colors.primary} /> : null}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  errorText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
  },
  questionMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  badgeWrap: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  questionText: {
    fontSize: 15.5,
    lineHeight: 23,
    fontWeight: "700",
  },
  reviewBox: {
    gap: 8,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  reviewTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  reviewText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  explanationLabel: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  footerArea: {
    alignItems: "center",
    gap: 10,
    paddingTop: 2,
  },
  endText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
});
