import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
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
import { useAppSession } from "@/lib/session";
import { fetchNotes, fetchNotesOptions } from "@/lib/api/authed";
import { toApiErrorMessage } from "@/lib/api/http";
import type {
  NoteItem,
  NotesListResponse,
  NotesOptions,
} from "@/lib/api/notes-types";
import {
  formatBytes,
  formatNumber,
  getNoteTitle,
} from "@/lib/format";

const PAGE_SIZE = 10;

export default function LibraryScreen() {
  const router = useRouter();
  const { t, language } = useI18n();
  const { colors, radii } = useTheme();
  const { user, isPending } = useAppSession();
  const signedIn = Boolean(user);

  const [options, setOptions] = useState<NotesOptions>({
    classes: [],
    subjects: [],
    chapters: [],
  });
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [page, setPage] = useState(1);
  const [list, setList] = useState<NotesListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
      setLoading(true);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!signedIn) {
      return;
    }
    let active = true;
    fetchNotesOptions()
      .then((result) => {
        if (active) {
          setOptions(result);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [refreshKey, signedIn]);

  useEffect(() => {
    if (!signedIn) {
      return;
    }
    let active = true;
    fetchNotes({
      page,
      limit: PAGE_SIZE,
      q: debouncedQuery || undefined,
      classId: classId || undefined,
      subjectId: subjectId || undefined,
      chapterId: chapterId || undefined,
    })
      .then((result) => {
        if (!active) {
          return;
        }
        setList(result);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) {
          return;
        }
        setError(toApiErrorMessage(loadError, t("notes.loadError")));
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
  }, [chapterId, classId, debouncedQuery, page, refreshKey, signedIn, subjectId, t]);

  const classOptions = useMemo<SelectOption[]>(
    () =>
      options.classes.map((item) => ({
        value: item.id,
        label: item.name,
        subtitle: `${formatNumber(item.noteCount, language)} ${t("notes.count")}`,
      })),
    [language, options.classes, t],
  );

  const subjectOptions = useMemo<SelectOption[]>(
    () =>
      options.subjects
        .filter((subject) => !classId || subject.classId === classId)
        .map((subject) => ({
          value: subject.id,
          label: subject.name,
          subtitle: `${formatNumber(subject.noteCount, language)} ${t("notes.count")}`,
        })),
    [classId, language, options.subjects, t],
  );

  const chapterOptions = useMemo<SelectOption[]>(
    () =>
      options.chapters
        .filter((chapter) => !subjectId || chapter.subjectId === subjectId)
        .map((chapter) => ({
          value: chapter.id,
          label: chapter.name,
          subtitle: `${formatNumber(chapter.noteCount, language)} ${t("notes.count")}`,
        })),
    [language, options.chapters, subjectId, t],
  );

  const hasActiveFilters = Boolean(
    debouncedQuery || classId || subjectId || chapterId,
  );

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setClassId("");
    setSubjectId("");
    setChapterId("");
    setPage(1);
  };

  const refresh = useCallback(() => {
    setRefreshing(true);
    setRefreshKey((key) => key + 1);
  }, []);

  const revealNote = (note: NoteItem) => {
    router.push({ pathname: "/note/[noteId]", params: { noteId: note.id } });
  };

  const meta = list?.meta;
  const notes = list?.data ?? [];

  if (isPending) {
    return (
      <Screen scroll={false}>
        <AppHeader title={t("notes.title")} subtitle={t("notes.subtitle")} showBack={false} />
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  if (!signedIn) {
    return (
      <Screen>
        <AppHeader title={t("notes.title")} subtitle={t("notes.subtitle")} showBack={false} />
        <EmptyState
          icon="lock-closed-outline"
          title={t("common.authRequiredTitle")}
          description={t("notes.authDesc")}
          actionLabel={t("common.signIn")}
          onAction={() => router.push("/auth/login")}
        />
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <AppHeader title={t("notes.title")} subtitle={t("notes.subtitle")} showBack={false} />

      <TextField
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder={t("notes.searchPlaceholder")}
        icon="search-outline"
        autoCorrect={false}
        returnKeyType="search"
      />

      <Card style={styles.filtersCard}>
        <View style={styles.filtersRow}>
          <View style={styles.filterCol}>
            <SelectField
              value={classId}
              options={classOptions}
              placeholder={t("notes.allClasses")}
              modalTitle={t("notes.allClasses")}
              allowClear
              clearLabel={t("notes.allClasses")}
              onChange={(next) => {
                setClassId(next);
                setSubjectId("");
                setChapterId("");
                setPage(1);
              }}
            />
          </View>
          <View style={styles.filterCol}>
            <SelectField
              value={subjectId}
              options={subjectOptions}
              placeholder={t("notes.allSubjects")}
              modalTitle={t("notes.allSubjects")}
              allowClear
              clearLabel={t("notes.allSubjects")}
              onChange={(next) => {
                setSubjectId(next);
                setChapterId("");
                setPage(1);
              }}
            />
          </View>
        </View>
        <SelectField
          value={chapterId}
          options={chapterOptions}
          placeholder={t("notes.allChapters")}
          modalTitle={t("notes.allChapters")}
          allowClear
          clearLabel={t("notes.allChapters")}
          onChange={(next) => {
            setChapterId(next);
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
          {meta
            ? `${formatNumber(meta.total, language)} ${t("notes.count")}`
            : t("common.loading")}
        </Text>
        {meta && meta.totalPages > 0 ? (
          <Text style={[styles.metaText, { color: colors.textFaint }]}>
            {t("questions.pageOf", { page: meta.page, total: meta.totalPages })}
          </Text>
        ) : null}
      </View>

      {loading && !list ? (
        <LoadingState label={t("common.loading")} />
      ) : error && !list ? (
        <ErrorState
          message={error}
          retryLabel={t("common.retry")}
          onRetry={() => {
            setLoading(true);
            setRefreshKey((key) => key + 1);
          }}
        />
      ) : notes.length === 0 ? (
        <EmptyState
          icon="document-text-outline"
          title={t("notes.empty")}
          actionLabel={hasActiveFilters ? t("questions.reset") : undefined}
          onAction={hasActiveFilters ? resetFilters : undefined}
        />
      ) : (
        <View style={{ gap: 12 }}>
          {error ? (
            <Text style={[styles.inlineError, { color: colors.danger }]}>{error}</Text>
          ) : null}
          {notes.map((note) => {
            const title = getNoteTitle(note, language);
            return (
              <Card key={note.id} onPress={() => revealNote(note)} style={{ gap: 10 }}>
                <View style={styles.cardTop}>
                  <View style={styles.badgeWrap}>
                    <Badge label="PDF" tone="accent" />
                    {note.subjectName ? <Badge label={note.subjectName} tone="primary" /> : null}
                    {note.className ? <Badge label={note.className} tone="neutral" /> : null}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
                </View>
                <Text style={[styles.noteTitle, { color: colors.text }]} numberOfLines={2}>
                  {title}
                </Text>
                {note.description ? (
                  <Text style={[styles.noteDesc, { color: colors.textMuted }]} numberOfLines={2}>
                    {note.description}
                  </Text>
                ) : null}
                <View style={styles.cardBottom}>
                  <Text style={[styles.noteMeta, { color: colors.textFaint }]}>
                    {t("notes.fileSize", { size: formatBytes(note.fileSizeBytes) })}
                  </Text>
                  <View
                    style={[
                      styles.downloadPill,
                      { backgroundColor: colors.primarySoft, borderRadius: radii.pill },
                    ]}
                  >
                    <Ionicons name="download-outline" size={13} color={colors.primary} />
                    <Text style={[styles.downloadText, { color: colors.primary }]}>
                      {formatNumber(note.downloads, language)}
                    </Text>
                  </View>
                </View>
              </Card>
            );
          })}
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
  noteTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
  },
  noteDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  noteMeta: {
    fontSize: 12,
    fontWeight: "600",
  },
  downloadPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  downloadText: {
    fontSize: 11.5,
    fontWeight: "800",
  },
  pager: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 2,
  },
});
