import { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "@/components/ui/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import { Stepper } from "@/components/ui/stepper";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useI18n } from "@/i18n/i18n-provider";
import { useTheme } from "@/theme/theme-provider";
import { useAppSession } from "@/lib/session";
import { createInstantExam, fetchInstantExamOptions } from "@/lib/api/public";
import { createOwnedExam, fetchOwnedExamOptions } from "@/lib/api/authed";
import { toApiErrorMessage } from "@/lib/api/http";
import type { CreateInstantExamInput, InstantExamOptions } from "@/lib/api/types";
import { formatNumber } from "@/lib/format";

type ScopeMode = "subject" | "chapters";

type ExamParams = {
  chapterId?: string;
  subjectId?: string;
  recommendedCount?: string;
  stamp?: string;
};

export default function ExamsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<ExamParams>();
  const { t, language } = useI18n();
  const { colors, radii } = useTheme();
  const { isPending, role, user } = useAppSession();
  const isStudent = Boolean(user) && role === "student";

  const [options, setOptions] = useState<InstantExamOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [mode, setMode] = useState<ScopeMode>("subject");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState(10);
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const appliedPrefill = useRef<string>("");

  useFocusEffect(
    useCallback(() => {
      void refreshKey;
      if (isPending) {
        return;
      }
      let active = true;
      setLoading(true);
      (isStudent ? fetchOwnedExamOptions() : fetchInstantExamOptions())
        .then((result) => {
          if (!active) {
            return;
          }
          setOptions(result);
          setError(null);
          // Apply a suggestion passed from the Home screen once per navigation stamp.
          if (params.chapterId) {
            const key = `${params.chapterId}|${params.stamp ?? ""}`;
            const chapter = result.chapters.find((item) => item.id === params.chapterId);
            if (chapter && appliedPrefill.current !== key) {
              appliedPrefill.current = key;
              const recommended = Number(params.recommendedCount);
              const subjectId = params.subjectId || chapter.subjectId;
              setMode("chapters");
              setSelectedSubjectId(subjectId);
              setSelectedChapterIds([chapter.id]);
              if (Number.isFinite(recommended) && recommended >= 1) {
                const count = Math.min(50, Math.max(1, Math.round(recommended)));
                setQuestionCount(count);
                setDurationMinutes(Math.min(300, Math.max(1, count)));
              }
              setCreateError(null);
            }
          }
        })
        .catch(() => {
          if (active) {
            setError(t("exams.loadError"));
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });
      return () => {
        active = false;
      };
    }, [
      isPending,
      isStudent,
      params.chapterId,
      params.recommendedCount,
      params.stamp,
      params.subjectId,
      refreshKey,
      t,
    ]),
  );

  const selectedSubject = useMemo(
    () => options?.subjects.find((subject) => subject.id === selectedSubjectId) ?? null,
    [options, selectedSubjectId],
  );

  const selectedChapters = useMemo(
    () => (options?.chapters ?? []).filter((chapter) => selectedChapterIds.includes(chapter.id)),
    [options?.chapters, selectedChapterIds],
  );

  const maxAvailable = useMemo(() => {
    if (mode === "subject") {
      return selectedSubject ? selectedSubject.questionCount : null;
    }
    if (selectedChapters.length === 0) {
      return null;
    }
    return selectedChapters.reduce((sum, chapter) => sum + chapter.questionCount, 0);
  }, [mode, selectedChapters, selectedSubject]);

  const subjectOptions = useMemo<SelectOption[]>(
    () =>
      (options?.subjects ?? []).map((subject) => ({
        value: subject.id,
        label: subject.name,
        subtitle: `${formatNumber(subject.questionCount, language)} ${t("questions.count")}`,
      })),
    [language, options, t],
  );

  const maxQuestions = Math.max(1, Math.min(50, maxAvailable ?? 50));
  const effectiveQuestionCount = Math.min(questionCount, maxQuestions);

  const changeQuestionCount = (next: number) => {
    setQuestionCount(next);
    setDurationMinutes(Math.min(300, Math.max(1, next)));
  };

  const toggleChapter = (chapterId: string, subjectId: string) => {
    setSelectedChapterIds((current) =>
      current.includes(chapterId)
        ? current.filter((id) => id !== chapterId)
        : [...current, chapterId],
    );
    if (!selectedSubjectId) {
      setSelectedSubjectId(subjectId);
    }
    setCreateError(null);
  };

  const startExam = async () => {
    if (creating) {
      return;
    }
    let input: CreateInstantExamInput;
    if (mode === "subject") {
      if (!selectedSubjectId) {
        setCreateError(t("exams.noSubject"));
        return;
      }
      input = {
        scope: { type: "subject", subjectId: selectedSubjectId },
        questionCount: effectiveQuestionCount,
        durationMinutes,
      };
    } else {
      if (selectedChapterIds.length === 0) {
        setCreateError(t("exams.noChapters"));
        return;
      }
      const maxAllowed = Math.max(1, Math.min(50, selectedChapters.reduce((sum, c) => sum + c.questionCount, 0)));
      if (effectiveQuestionCount > maxAllowed) {
        setCreateError(t("exams.rangeError"));
        return;
      }
      input = {
        scope: { type: "chapters", chapterIds: selectedChapterIds },
        questionCount: effectiveQuestionCount,
        durationMinutes,
      };
    }
    if (effectiveQuestionCount < 1 || effectiveQuestionCount > 50 || durationMinutes < 1 || durationMinutes > 300) {
      setCreateError(t("exams.rangeError"));
      return;
    }
    setCreateError(null);
    setCreating(true);
    try {
      const session = isStudent ? await createOwnedExam(input) : await createInstantExam(input);
      router.push({
        pathname: "/exam/[sessionId]",
        params: { sessionId: session.id, owned: isStudent ? "1" : "0" },
      });
    } catch (createFailure) {
      setCreateError(toApiErrorMessage(createFailure, t("exams.loadError")));
    } finally {
      setCreating(false);
    }
  };

  const hasOptions = Boolean(options && options.subjects.length > 0);

  return (
    <Screen>
      <AppHeader title={t("exams.title")} subtitle={t("exams.subtitle")} showBack={false} />

      <Card
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          backgroundColor: isStudent ? colors.primarySoft : colors.inputBackground,
          borderColor: isStudent ? colors.primary : colors.border,
        }}
      >
        <Ionicons
          name={isStudent ? "cloud-done-outline" : "server-outline"}
          size={20}
          color={isStudent ? colors.primary : colors.textMuted}
        />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {isStudent ? t("exams.studentSync") : t("exams.publicNote")}
        </Text>
      </Card>

      {loading && !options ? (
        <LoadingState label={t("common.loading")} />
      ) : error && !options ? (
        <ErrorState
          message={error}
          retryLabel={t("common.retry")}
          onRetry={() => setRefreshKey((key) => key + 1)}
        />
      ) : !hasOptions ? (
        <EmptyState
          icon="timer-outline"
          title={t("exams.noOptions")}
          actionLabel={t("common.retry")}
          onAction={() => setRefreshKey((key) => key + 1)}
        />
      ) : (
        <Card style={{ gap: 16 }}>
          <SegmentedControl
            value={mode}
            onChange={(next) => {
              setMode(next as ScopeMode);
              setCreateError(null);
            }}
            options={[
              { label: t("exams.bySubject"), value: "subject", icon: "book-outline" },
              { label: t("exams.byChapters"), value: "chapters", icon: "albums-outline" },
            ]}
          />

          {mode === "subject" ? (
            <SelectField
              label={t("exams.selectSubject")}
              value={selectedSubjectId}
              options={subjectOptions}
              placeholder={t("exams.selectSubject")}
              modalTitle={t("exams.selectSubject")}
              onChange={(next) => {
                setSelectedSubjectId(next);
                setCreateError(null);
              }}
              hint={
                selectedSubject
                  ? `${formatNumber(selectedSubject.questionCount, language)} ${t("questions.count")}`
                  : undefined
              }
            />
          ) : (
            <View style={{ gap: 9 }}>
              <View style={styles.chapterHeader}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>{t("exams.selectChapters")}</Text>
                <Badge
                  label={t("exams.chaptersSelected", { count: selectedChapterIds.length })}
                  tone={selectedChapterIds.length > 0 ? "primary" : "neutral"}
                />
              </View>
              <ScrollView
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                style={[
                  styles.chapterList,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    borderRadius: radii.md,
                  },
                ]}
                contentContainerStyle={{ padding: 6, gap: 5 }}
              >
                {(options?.chapters ?? []).map((chapter) => {
                  const active = selectedChapterIds.includes(chapter.id);
                  return (
                    <Pressable
                      key={chapter.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: active }}
                      onPress={() => toggleChapter(chapter.id, chapter.subjectId)}
                      style={[
                        styles.chapterRow,
                        {
                          backgroundColor: active ? colors.primarySoft : "transparent",
                          borderRadius: radii.sm,
                        },
                      ]}
                    >
                      <Ionicons
                        name={active ? "checkmark-circle" : "ellipse-outline"}
                        size={21}
                        color={active ? colors.primary : colors.textFaint}
                      />
                      <View style={{ flex: 1, gap: 1 }}>
                        <Text style={[styles.chapterName, { color: colors.text }]} numberOfLines={2}>
                          {chapter.name}
                        </Text>
                        <Text style={[styles.chapterMeta, { color: colors.textMuted }]} numberOfLines={1}>
                          {chapter.subjectName} · {formatNumber(chapter.questionCount, language)}{" "}
                          {t("questions.count")}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <Stepper
            label={t("exams.questionCount")}
            value={effectiveQuestionCount}
            min={1}
            max={maxQuestions}
            step={1}
            onChange={changeQuestionCount}
          />
          <Stepper
            label={t("exams.durationMinutes")}
            value={durationMinutes}
            min={1}
            max={300}
            step={5}
            hint={t("exams.durationHint")}
            onChange={setDurationMinutes}
          />

          {createError ? (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: radii.md }]}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{createError}</Text>
            </View>
          ) : null}

          <Button
            label={creating ? t("exams.creating") : t("exams.start")}
            icon="play"
            size="lg"
            fullWidth
            loading={creating}
            onPress={() => void startExam()}
          />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  noteText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  chapterHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  chapterList: {
    maxHeight: 290,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chapterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 9,
  },
  chapterName: {
    fontSize: 13.5,
    fontWeight: "700",
    lineHeight: 18,
  },
  chapterMeta: {
    fontSize: 11.5,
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
});
