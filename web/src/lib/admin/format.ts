import type { Language, LocalizedText } from "@/lib/admin/types";

export const ADMIN_TIME_ZONE = "Asia/Dhaka";

export function localized(text: LocalizedText | undefined, locale: Language) {
  if (!text) {
    return "";
  }
  return text[locale] || text.en;
}

export function formatNumber(value: number, locale: Language) {
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US", {
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatPercent(value: number, locale: Language) {
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US", {
    maximumFractionDigits: 0,
  }).format(value) + "%";
}

export function formatDate(
  value: string | Date,
  locale: Language,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" },
) {
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-US", {
    timeZone: ADMIN_TIME_ZONE,
    ...options,
  }).format(new Date(value));
}

export function formatDateTime(value: string | Date, locale: Language) {
  return formatDate(value, locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatTime(value: string | Date, locale: Language) {
  return formatDate(value, locale, { hour: "numeric", minute: "2-digit" });
}

export function formatMonth(value: string, locale: Language) {
  return formatDate(value, locale, { month: "short" });
}

export function formatRelative(value: string, locale: Language) {
  const diffMs = new Date(value).getTime() - Date.now();
  const diffMinutes = Math.round(diffMs / 60_000);
  const formatter = new Intl.RelativeTimeFormat(locale === "bn" ? "bn" : "en", {
    numeric: "auto",
  });
  if (Math.abs(diffMinutes) < 60) {
    return formatter.format(diffMinutes, "minute");
  }
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return formatter.format(diffHours, "hour");
  }
  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) {
    return formatter.format(diffDays, "day");
  }
  return formatter.format(Math.round(diffDays / 30), "month");
}

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

export function toDhakaDateTimeInput(value?: string) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Date(date.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 16);
}

export function fromDhakaDateTimeInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  const date = new Date(`${trimmed}:00+06:00`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function formatFileSize(sizeMb: number, locale: Language) {
  if (sizeMb < 1) {
    return `${formatNumber(Math.round(sizeMb * 1024), locale)} KB`;
  }
  return `${formatNumber(sizeMb, locale)} MB`;
}

export function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) {
    return;
  }
  const headers = Object.keys(rows[0] ?? {});
  const escape = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };
  const content = [
    headers.map(escape).join(","),
    ...rows.map((row) => headers.map((header) => escape(row[header])).join(",")),
  ].join("\r\n");
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${Array.from(parts[0] ?? "")[0] ?? ""}${Array.from(parts[1] ?? "")[0] ?? ""}`.toUpperCase();
  }
  return Array.from(name).slice(0, 2).join("").toUpperCase();
}
