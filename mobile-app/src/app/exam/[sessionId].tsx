import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnswerOption, type AnswerVisualState } from "@/components/ui/answer-option";
import { AppHeader } from "@/components/ui/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Screen } from "@/components/ui/screen";
import { SectionTitle } from "@/components/ui/section-title";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { useI18n } from "@/i18n/i18n-provider";
import { useToast } from "@/providers/toast-provider";
import { useTheme } from "@/theme/theme-provider";
import {
  fetchInstantExamSession,
  submitInstantExam,
} from "@/lib/api/public";
import {
  fetchOwnedExamSession,
  submitOwnedExam,
} from "@/lib/api/authed";
import { ApiError, toApiErrorMessage } from "@/lib/api/http";
import type {
  InstantExamResult,
  InstantExamSession,
  PublicQuestion,
} from "@/lib/api/types";
import { formatDuration, formatNumber } from "@/lib/format";

type ExamParams = {
  sessionId?: string;
  owned?: string;
};

export default function ExamScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<ExamParams>();
  const sessionId = Array.isArray(params.sessionId) ? params.sessionId[0] : (params.sessionId ?? "");
  const owned = params.owned === "1";
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { showToast } = useToast();
  const { colors, radii } = useTheme();

  const [session, setSession] = useState<InstantExamSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deadlineAt, setDeadlineAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);

  const submittingRef = useRef(false);
  const autoSubmitRef = useRef(false);

  useEffect(() => {
    let active = true;
    const request = owned ? fetchOwnedExamSession(sessionId) : fetchInstantExamSession(sessionId);
    request
      .then((result) => {
        if (!active) {
          return;
        }
        setSession(result);
        setLoadError(null);
        if (result.status === "active") {
          const serverNow = new Date(result.serverTime).getTime();
          const expires = new Date(result.expiresAt).getTime();
          const delta =
            Number.isFinite(serverNow) && Number.isFinite(expires)
              ? expires - serverNow
              : result.durationSeconds * 1000;
          const deadline = Date.now() + Math.max(0, delta);
          autoSubmitRef.current = false;
          setDeadlineAt(deadline);
          setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
        } else {
          autoSubmitRef.current = false;
          setDeadlineAt(null);
          setRemaining(0);
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setLoadError(toApiErrorMessage(error, t("exam.loadError")));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [owned, reloadKey, sessionId, t]);

  const questions = useMemo(() => session?.questions ?? [], [session]);
  const currentQuestion = questions[currentIndex] ?? null;
  const answeredCount = useMemo(
    () => questions.filter((question) => (answers[question.id]?.length ?? 0) > 0).length,
    [answers, questions],
  );
  const unansweredCount = Math.max(0, questions.length - answeredCount);

  const submitExam = useCallback(
    async (auto: boolean) => {
      if (submittingRef.current || !sessionId) {
        return;
      }
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError(null);
      const payload = {
        answers: questions
          .map((question) => ({
            questionId: question.id,
            selectedIndexes: answers[question.id] ?? [],
          }))
          .filter((answer) => answer.selectedIndexes.length > 0),
      };
      try {
        const result = owned
          ? await submitOwnedExam(sessionId, payload)
          : await submitInstantExam(sessionId, payload);
        setSession(result);
        setDeadlineAt(null);
        setRemaining(0);
        if (auto) {
          showToast(t("exam.autoSubmitted"), "info");
        }
      } catch (error: unknown) {
        if (error instanceof ApiError && error.code === "EXAM_EXPIRED") {
          setSubmitError(t("exam.loadError"));
        } else {
          setSubmitError(toApiErrorMessage(error, t("exam.submitError")));
        }
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [answers, owned, questions, sessionId, showToast, t],
  );

  useEffect(() => {
    if (!session || session.status !== "active" || deadlineAt === null) {
      return;
    }
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadlineAt - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds <= 0 && !autoSubmitRef.current) {
        autoSubmitRef.current = true;
        void submitExam(true);
      }
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [deadlineAt, session, submitExam]);

  const goToExams = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/exams");
    }
  }, [router]);

  const confirmLeave = useCallback(() => {
    if (!session || session.status !== "active") {
      goToExams();
      return;
    }
    Alert.alert(t("exam.leaveTitle"), t("exam.leaveMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.back"), style: "destructive", onPress: goToExams },
    ]);
  }, [goToExams, session, t]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (session?.status === "active") {
        confirmLeave();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [confirmLeave, session?.status]);

  const selectOption = (optionIndex: number) => {
    if (!currentQuestion || submitting) {
      return;
    }
    const multiple = currentQuestion.type === "multiple_choice";
    setAnswers((current) => {
      const existing = current[currentQuestion.id] ?? [];
      if (multiple) {
        return {
          ...current,
          [currentQuestion.id]: existing.includes(optionIndex)
            ? existing.filter((index) => index !== optionIndex)
            : [...existing, optionIndex].sort((a, b) => a - b),
        };
      }
      return { ...current, [currentQuestion.id]: [optionIndex] };
    });
  };

  const confirmSubmit = () => {
    if (submitting) {
      return;
    }
    Alert.alert(
      t("exam.submitTitle"),
      t("exam.submitMessage", { unanswered: unansweredCount }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("exam.submit"),
          style: "destructive",
          onPress: () => void submitExam(false),
        },
      ],
    );
  };

  if (loading && !session) {
    return (
      <Screen scroll={false}>
        <AppHeader
          title={t("exam.title")}
          onBack={() => (router.canGoBack() ? router.back() : router.replace("/exams"))}
        />
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  if (loadError && !session) {
    return (
      <Screen>
        <AppHeader
          title={t("exam.title")}
          onBack={() => (router.canGoBack() ? router.back() : router.replace("/exams"))}
        />
        <ErrorState
          message={loadError}
          retryLabel={t("common.retry")}
          onRetry={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        />
      </Screen>
    );
  }

  if (!session) {
    return null;
  }

  if (session.status === "submitted" && session.result) {
    return (
      <ResultView
        session={session}
        result={session.result}
        onBack={goToExams}
      />
    );
  }

  if (!currentQuestion) {
    return (
      <Screen>
        <AppHeader title={t("exam.title")} onBack={confirmLeave} />
        <ErrorState message={t("exam.loadError")} retryLabel={t("common.retry")} onRetry={goToExams} />
      </Screen>
    );
  }

  const selectedIndexes = answers[currentQuestion.id] ?? [];
  const totalSeconds = Math.max(1, session.durationSeconds);
  const timerColor = remaining <= 30 ? colors.danger : remaining <= 60 ? colors.warning : colors.primary;

  return (
    <Screen
      edges={["top"]}
      footer={
        <View
          style={[
            styles.footerBar,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 10),
            },
          ]}
        >
          <Button
            label={t("common.previous")}
            icon="chevron-back"
            variant="secondary"
            size="sm"
            disabled={currentIndex === 0 || submitting}
            onPress={() => setCurrentIndex((index) => Math.max(0, index - 1))}
            style={{ flex: 1 }}
          />
          <Button
            label={t("common.next")}
            iconRight="chevron-forward"
            variant="secondary"
            size="sm"
            disabled={currentIndex >= questions.length - 1 || submitting}
            onPress={() => setCurrentIndex((index) => Math.min(questions.length - 1, index + 1))}
            style={{ flex: 1 }}
          />
          <Button
            label={t("exam.submit")}
            icon="checkmark-done-outline"
            size="sm"
            loading={submitting}
            onPress={confirmSubmit}
            style={{ flex: 1.35 }}
          />
        </View>
      }
    >
      <AppHeader title={t("exam.title")} onBack={confirmLeave} />

      <Card style={{ gap: 10 }}>
        <View style={styles.timerTop}>
          <View style={styles.timerLabelRow}>
            <Ionicons name="time-outline" size={18} color={timerColor} />
            <Text style={[styles.timerLabel, { color: colors.textMuted }]}>{t("exam.timeLeft")}</Text>
          </View>
          <Text style={[styles.timerValue, { color: timerColor }]}>{formatDuration(remaining)}</Text>
        </View>
        <ProgressBar value={remaining / totalSeconds} color={timerColor} />
        <View style={styles.timerStats}>
          <Text style={[styles.timerStatText, { color: colors.textMuted }]}>
            {t("exam.answered", { count: answeredCount })}
          </Text>
          <Text style={[styles.timerStatText, { color: colors.textMuted }]}>
            {t("exam.unanswered", { count: unansweredCount })}
          </Text>
        </View>
      </Card>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.navigatorRow}
      >
        {questions.map((question, index) => {
          const answered = (answers[question.id]?.length ?? 0) > 0;
          const active = index === currentIndex;
          return (
            <Button
              key={question.id}
              label={String(index + 1)}
              size="sm"
              variant={active ? "primary" : answered ? "secondary" : "outline"}
              onPress={() => setCurrentIndex(index)}
            />
          );
        })}
      </ScrollView>

      {submitError ? (
        <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: radii.md }]}>
          <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
          <Text style={[styles.errorText, { color: colors.danger }]}>{submitError}</Text>
        </View>
      ) : null}

      <Card style={{ gap: 14 }}>
        <View style={styles.questionHeader}>
          <Badge
            label={t("exam.question", { current: currentIndex + 1, total: questions.length })}
            tone="primary"
          />
          <Badge label={currentQuestion.subjectName} tone="neutral" />
        </View>
        <View style={styles.badgeWrap}>
          {currentQuestion.chapterName ? (
            <Badge label={currentQuestion.chapterName} tone="accent" />
          ) : null}
          <Badge label={t(`questions.${currentQuestion.difficulty}`)} tone="neutral" />
        </View>
        <Text style={[styles.questionText, { color: colors.text }]}>{currentQuestion.question}</Text>
        <View style={{ gap: 9 }}>
          {currentQuestion.options.map((option, optionIndex) => (
            <AnswerOption
              key={`${currentQuestion.id}-${optionIndex}`}
              index={optionIndex}
              text={option}
              state={selectedIndexes.includes(optionIndex) ? "selected" : "default"}
              disabled={submitting}
              onPress={() => selectOption(optionIndex)}
            />
          ))}
        </View>
      </Card>
    </Screen>
  );
}

function ResultView({
  session,
  result,
  onBack,
}: {
  session: InstantExamSession;
  result: InstantExamResult;
  onBack: () => void;
}) {
  const { t, language } = useI18n();
  const { colors, radii } = useTheme();

  const reviewsByQuestion = useMemo(() => {
    const map = new Map<string, InstantExamResult["answers"][number]>();
    for (const review of result.answers) {
      map.set(review.questionId, review);
    }
    return map;
  }, [result.answers]);

  const visualState = (question: PublicQuestion, review: InstantExamResult["answers"][number] | undefined, optionIndex: number): AnswerVisualState => {
    if (!review) {
      return "default";
    }
    if (review.correctIndexes.includes(optionIndex)) {
      return "correct";
    }
    if (review.selectedIndexes.includes(optionIndex)) {
      return "incorrect";
    }
    return "default";
  };

  return (
    <Screen>
      <AppHeader title={t("exam.resultTitle")} onBack={onBack} />

      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.resultHero, { borderRadius: radii.xl }]}
      >
        <Badge label={t("exam.submitted")} tone="success" />
        <Text style={styles.resultPercent}>{Math.round(result.percent * 10) / 10}%</Text>
        <Text style={styles.resultSubtitle}>
          {t("exam.score")}: {formatNumber(result.score, language)} / {formatNumber(result.totalMarks, language)}
        </Text>
        <View style={styles.resultProgress}>
          <ProgressBar value={result.percent / 100} color="#ffffff" />
        </View>
      </LinearGradient>

      <View style={styles.resultStatsGrid}>
        <Card style={styles.resultStatCard}>
          <Text style={[styles.resultStatLabel, { color: colors.textMuted }]}>{t("exam.correct")}</Text>
          <Text style={[styles.resultStatValue, { color: colors.text }]}>
            {formatNumber(result.correctCount, language)} / {formatNumber(result.totalCount, language)}
          </Text>
        </Card>
        <Card style={styles.resultStatCard}>
          <Text style={[styles.resultStatLabel, { color: colors.textMuted }]}>{t("exam.timeSpent")}</Text>
          <Text style={[styles.resultStatValue, { color: colors.text }]}>
            {formatDuration(result.timeSpentSeconds)}
          </Text>
        </Card>
      </View>

      <SectionTitle title={t("exam.review")} />

      {session.questions.map((question, index) => {
        const review = reviewsByQuestion.get(question.id);
        const unanswered = !review || review.selectedIndexes.length === 0;
        const correct = Boolean(review?.correct);
        return (
          <Card key={question.id} style={{ gap: 12 }}>
            <View style={styles.reviewTop}>
              <Text style={[styles.reviewIndex, { color: colors.textMuted }]}>
                {t("exam.question", { current: index + 1, total: session.questions.length })}
              </Text>
              <Badge
                label={
                  unanswered
                    ? t("exam.notAnswered")
                    : correct
                      ? t("practice.correct")
                      : t("practice.incorrect")
                }
                tone={unanswered ? "neutral" : correct ? "success" : "danger"}
              />
            </View>
            <Text style={[styles.questionText, { color: colors.text }]}>{question.question}</Text>
            <View style={{ gap: 8 }}>
              {question.options.map((option, optionIndex) => (
                <AnswerOption
                  key={`${question.id}-${optionIndex}`}
                  index={optionIndex}
                  text={option}
                  state={visualState(question, review, optionIndex)}
                  disabled
                />
              ))}
            </View>
            {review ? (
              <View
                style={[
                  styles.reviewBox,
                  {
                    borderColor: correct ? colors.success : unanswered ? colors.border : colors.danger,
                    backgroundColor: correct
                      ? colors.successSoft
                      : unanswered
                        ? colors.inputBackground
                        : colors.dangerSoft,
                    borderRadius: radii.md,
                  },
                ]}
              >
                <Text style={[styles.reviewLabel, { color: colors.textMuted }]}>
                  {t("exam.correctAnswer")}
                </Text>
                <Text style={[styles.reviewText, { color: colors.text }]}>
                  {review.correctIndexes
                    .map((correctIndex) => question.options[correctIndex])
                    .filter(Boolean)
                    .join(", ")}
                </Text>
                {review.explanation?.trim() ? (
                  <>
                    <Text style={[styles.reviewLabel, { color: colors.textMuted }]}>
                      {t("exam.explanation")}
                    </Text>
                    <Text style={[styles.reviewText, { color: colors.text }]}>
                      {review.explanation.trim()}
                    </Text>
                  </>
                ) : null}
              </View>
            ) : null}
          </Card>
        );
      })}

      <Button label={t("exam.backToExams")} icon="arrow-back" onPress={onBack} fullWidth size="lg" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  footerBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  timerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timerLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timerLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  timerValue: {
    fontSize: 24,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.4,
  },
  timerStats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  timerStatText: {
    fontSize: 12,
    fontWeight: "600",
  },
  navigatorRow: {
    gap: 7,
    paddingVertical: 2,
    paddingRight: 6,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 11,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
  },
  questionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  badgeWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  questionText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "700",
  },
  resultHero: {
    padding: 22,
    gap: 8,
    alignItems: "center",
  },
  resultPercent: {
    color: "#ffffff",
    fontSize: 46,
    fontWeight: "900",
    letterSpacing: -1.5,
  },
  resultSubtitle: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 14,
    fontWeight: "600",
  },
  resultProgress: {
    width: "100%",
    marginTop: 6,
  },
  resultStatsGrid: {
    flexDirection: "row",
    gap: 10,
  },
  resultStatCard: {
    flex: 1,
    gap: 5,
  },
  resultStatLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  resultStatValue: {
    fontSize: 18,
    fontWeight: "900",
  },
  reviewTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  reviewIndex: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  reviewBox: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 5,
  },
  reviewLabel: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 2,
  },
  reviewText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
});
