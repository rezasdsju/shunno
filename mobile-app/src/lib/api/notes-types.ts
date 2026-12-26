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
