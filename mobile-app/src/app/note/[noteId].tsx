import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "@/components/ui/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useI18n } from "@/i18n/i18n-provider";
import { useToast } from "@/providers/toast-provider";
import { useTheme } from "@/theme/theme-provider";
import { useAppSession } from "@/lib/session";
import { downloadNotePdf, fetchNote } from "@/lib/api/authed";
import { toApiErrorMessage } from "@/lib/api/http";
import type { NoteItem } from "@/lib/api/notes-types";
import {
  formatBytes,
  formatDate,
  formatDateTime,
  formatNumber,
  getNoteTitle,
} from "@/lib/format";

type NoteParams = {
  noteId?: string;
};

export default function NoteDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<NoteParams>();
  const noteId = Array.isArray(params.noteId) ? params.noteId[0] : (params.noteId ?? "");
  const { t, language } = useI18n();
  const { showToast } = useToast();
  const { colors, radii } = useTheme();
  const { user, isPending } = useAppSession();
  const signedIn = Boolean(user);

  const [note, setNote] = useState<NoteItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!signedIn || !noteId) {
      return;
    }
    let active = true;
    fetchNote(noteId)
      .then((result) => {
        if (!active) {
          return;
        }
        setNote(result);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setLoadError(toApiErrorMessage(error, t("notes.loadError")));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [noteId, reloadKey, signedIn, t]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/library");
    }
  }, [router]);

  const handleDownload = async () => {
    if (!note || downloading) {
      return;
    }
    setDownloading(true);
    try {
      await downloadNotePdf(note, getNoteTitle(note, language));
      setNote((current) => (current ? { ...current, downloads: current.downloads + 1 } : current));
      showToast(t("notes.downloadSuccess"), "success");
    } catch (error: unknown) {
      showToast(toApiErrorMessage(error, t("notes.downloadError")), "error");
    } finally {
      setDownloading(false);
    }
  };

  if (isPending) {
    return (
      <Screen scroll={false}>
        <AppHeader title={t("notes.details")} onBack={goBack} />
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  if (!signedIn) {
    return (
      <Screen>
        <AppHeader title={t("notes.details")} onBack={goBack} />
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

  if (loading && !note) {
    return (
      <Screen scroll={false}>
        <AppHeader title={t("notes.details")} onBack={goBack} />
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  if (loadError && !note) {
    return (
      <Screen>
        <AppHeader title={t("notes.details")} onBack={goBack} />
        <ErrorState
          message={loadError}
          retryLabel={t("common.retry")}
          onRetry={() => {
            setLoading(true);
            setLoadError(null);
            setReloadKey((key) => key + 1);
          }}
        />
      </Screen>
    );
  }

  if (!note) {
    return (
      <Screen>
        <AppHeader title={t("notes.details")} onBack={goBack} />
        <EmptyState icon="document-text-outline" title={t("notes.loadError")} />
      </Screen>
    );
  }

  const title = getNoteTitle(note, language);
  const metadataRows = [
    { icon: "school-outline" as const, label: t("profile.classLabel"), value: note.className ?? t("notes.unknown") },
    { icon: "book-outline" as const, label: t("practice.subject"), value: note.subjectName ?? t("notes.unknown") },
    { icon: "albums-outline" as const, label: t("practice.chapter"), value: note.chapterName ?? t("notes.unknown") },
    { icon: "person-outline" as const, label: t("notes.uploadedBy"), value: note.uploadedByName ?? t("notes.unknown") },
    { icon: "calendar-outline" as const, label: t("notes.createdAt"), value: formatDate(note.createdAt, language) },
    { icon: "cloud-download-outline" as const, label: t("notes.downloads", { count: "" }).trim(), value: formatNumber(note.downloads, language) },
  ];

  return (
    <Screen>
      <AppHeader title={t("notes.details")} onBack={goBack} />

      <Card style={{ gap: 12 }}>
        <View style={styles.badgeWrap}>
          <Badge label="PDF" tone="accent" />
          {note.subjectName ? <Badge label={note.subjectName} tone="primary" /> : null}
          {note.chapterName ? <Badge label={note.chapterName} tone="neutral" /> : null}
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        <View style={styles.fileRow}>
          <View style={[styles.fileIcon, { backgroundColor: colors.primarySoft, borderRadius: radii.md }]}>
            <Ionicons name="document-text-outline" size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>
              {note.fileName}
            </Text>
            <Text style={[styles.fileMeta, { color: colors.textMuted }]}>
              {t("notes.fileSize", { size: formatBytes(note.fileSizeBytes) })} ·{" "}
              {formatDateTime(note.updatedAt, language)}
            </Text>
          </View>
        </View>
        <Button
          label={downloading ? t("notes.downloading") : t("notes.download")}
          icon="download-outline"
          size="lg"
          fullWidth
          loading={downloading}
          onPress={() => void handleDownload()}
        />
      </Card>

      <Card style={{ gap: 8 }}>
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t("notes.description")}
        </Text>
        <Text style={[styles.description, { color: colors.text }]}>
          {note.description?.trim() || t("notes.noDescription")}
        </Text>
        {note.tags.length > 0 ? (
          <View style={[styles.badgeWrap, { marginTop: 4 }]}>
            {note.tags.map((tag) => (
              <Badge key={tag} label={`#${tag}`} tone="neutral" />
            ))}
          </View>
        ) : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t("notes.metadata")}
        </Text>
        {metadataRows.map((row) => (
          <View key={row.label} style={styles.metaRow}>
            <Ionicons name={row.icon} size={17} color={colors.textFaint} />
            <Text style={[styles.metaLabel, { color: colors.textMuted }]}>{row.label}</Text>
            <Text style={[styles.metaValue, { color: colors.text }]} numberOfLines={2}>
              {row.value}
            </Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badgeWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  title: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  fileIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  fileName: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  fileMeta: {
    fontSize: 12,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  metaLabel: {
    width: 92,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
  },
  metaValue: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
});
