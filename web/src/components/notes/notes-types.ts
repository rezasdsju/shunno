export type NoteStatus = "published" | "draft";

export type NoteItem = {
  id: string;
  title: { en: string; bn: string };
  description: string;
  classId: string | null;
  className: string | null;
  subjectId: string | null;
  subjectName: string | null;
  chapterId: string | null;
  chapterName: string | null;
  status: NoteStatus;
  tags: string[];
  fileName: string;
  mimeType: "application/pdf";
  fileSizeBytes: number;
  downloads: number;
  uploadedByName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NoteSummary = {
  total: number;
  published: number;
  drafts: number;
  downloads: number;
  totalSizeBytes: number;
};

export type NoteFilterOption = {
  id: string;
  name: string;
  classId?: string | null;
  subjectId?: string | null;
  noteCount: number;
};

export type NotesOptions = {
  classes: NoteFilterOption[];
  subjects: NoteFilterOption[];
  chapters: NoteFilterOption[];
};

export type NotesListResponse = {
  data: NoteItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    summary?: NoteSummary;
  };
};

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

export function getNoteTitle(note: NoteItem, locale: string): string {
  if (locale === "bn") {
    return note.title.bn || note.title.en;
  }
  return note.title.en || note.title.bn;
}

export function formatNoteDate(value: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(value));
  } catch {
    return value;
  }
}
