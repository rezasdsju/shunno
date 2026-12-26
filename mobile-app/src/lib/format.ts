import type { NoteItem } from "@/lib/api/notes-types";
import type { Language } from "@/i18n/types";

export function formatDateTime(value: string | null | undefined, language: Language): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  try {
    return new Intl.DateTimeFormat(language === "bn" ? "bn-BD" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return value;
  }
}

export function formatDate(value: string | null | undefined, language: Language): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  try {
    return new Intl.DateTimeFormat(language === "bn" ? "bn-BD" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return value;
  }
}

export function formatNumber(value: number, language: Language): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  try {
    return new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-US").format(value);
  } catch {
    return String(value);
  }
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return `${Math.round(value * 10) / 10}%`;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 KB";
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${Math.max(1, Math.round(kb))} KB`;
  }
  const mb = kb / 1024;
  return `${mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
}

export function getNoteTitle(note: NoteItem, language: Language): string {
  if (language === "bn") {
    return note.title.bn || note.title.en || note.fileName;
  }
  return note.title.en || note.title.bn || note.fileName;
}

export function displayName(value: string | null | undefined, fallback = "?"): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

export function initialsOf(name: string | null | undefined): string {
  const parts = displayName(name, "S")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  return parts.map((part) => part.charAt(0).toUpperCase()).join("") || "S";
}
