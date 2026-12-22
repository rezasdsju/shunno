import type {
  AcademicNode,
  Difficulty,
  LocalizedText,
  Question,
  QuestionOption,
  QuestionType,
} from "@/lib/admin/types";

export type QuestionImportContext = {
  nodes: AcademicNode[];
  author: string;
  existingCount: number;
  now?: string;
};

export type QuestionImportResult = {
  questions: Question[];
  error: "parse" | "invalid" | null;
};

const QUESTION_TYPES: QuestionType[] = ["single", "multiple", "true-false"];
const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];
const SUBJECT_KINDS = new Set(["subject", "bcs", "department", "admission", "job"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toLocalizedText(value: unknown): LocalizedText | null {
  if (typeof value === "string") {
    const text = value.trim();
    return text ? { en: text, bn: text } : null;
  }
  if (!isRecord(value)) {
    return null;
  }
  const en = typeof value.en === "string" ? value.en.trim() : "";
  if (!en) {
    return null;
  }
  const bn = typeof value.bn === "string" ? value.bn.trim() : "";
  return { en, bn: bn || en };
}

function getAncestorOfKind(
  nodes: AcademicNode[],
  id: string | undefined,
  kind: AcademicNode["kind"],
) {
  const visited = new Set<string>();
  let current = id ? nodes.find((node) => node.id === id) : undefined;
  while (current && !visited.has(current.id)) {
    if (current.kind === kind) {
      return current;
    }
    visited.add(current.id);
    current = current.parentId
      ? nodes.find((node) => node.id === current?.parentId)
      : undefined;
  }
  return undefined;
}

function resolveNodeId(
  nodes: AcademicNode[],
  value: unknown,
  kinds: Set<string> | string[],
  fallback?: string,
) {
  if (typeof value === "string") {
    const node = nodes.find((item) => item.id === value);
    const allowed = Array.isArray(kinds) ? kinds.includes(node?.kind ?? "") : kinds.has(node?.kind ?? "");
    if (node && allowed) {
      return node.id;
    }
  }
  return fallback;
}

export function parseQuestionsImport(
  text: string,
  context: QuestionImportContext,
): QuestionImportResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { questions: [], error: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { questions: [], error: "parse" };
  }

  const rows = Array.isArray(parsed) ? parsed : null;
  if (!rows || rows.length === 0) {
    return { questions: [], error: "invalid" };
  }

  const { nodes, author, existingCount } = context;
  const levels = nodes.filter((node) => node.kind === "level");
  const subjects = nodes.filter((node) => SUBJECT_KINDS.has(node.kind));
  const defaultSubject = subjects[0];
  const defaultLevel =
    getAncestorOfKind(nodes, defaultSubject?.id, "level") ?? levels[0];

  if (!defaultSubject || !defaultLevel) {
    return { questions: [], error: "invalid" };
  }

  const now = context.now ?? new Date().toISOString();
  const stamp = Date.now().toString(36);
  const questions: Question[] = [];

  for (let index = 0; index < rows.length; index += 1) {
    const raw = rows[index];
    if (!isRecord(raw)) {
      return { questions: [], error: "invalid" };
    }

    const prompt = toLocalizedText(raw.prompt);
    const type = QUESTION_TYPES.find((item) => item === raw.type);
    const difficulty = DIFFICULTIES.find((item) => item === raw.difficulty);
    if (!prompt || !type || !difficulty) {
      return { questions: [], error: "invalid" };
    }

    if (!Array.isArray(raw.options) || raw.options.length < 2) {
      return { questions: [], error: "invalid" };
    }

    const options: QuestionOption[] = [];
    for (let optionIndex = 0; optionIndex < raw.options.length; optionIndex += 1) {
      const rawOption = raw.options[optionIndex];
      if (!isRecord(rawOption)) {
        return { questions: [], error: "invalid" };
      }
      const optionText = toLocalizedText(rawOption.text);
      if (!optionText) {
        return { questions: [], error: "invalid" };
      }
      options.push({
        id: `opt-${stamp}-${index}-${optionIndex}`,
        text: optionText,
        correct: rawOption.correct === true,
      });
    }

    if (!options.some((option) => option.correct)) {
      return { questions: [], error: "invalid" };
    }

    if (type === "single") {
      const firstCorrect = options.findIndex((option) => option.correct);
      options.forEach((option, optionIndex) => {
        option.correct = optionIndex === firstCorrect;
      });
    }

    const explanation = toLocalizedText(raw.explanation) ?? { en: "", bn: "" };
    const marks =
      typeof raw.marks === "number" && Number.isFinite(raw.marks) && raw.marks > 0
        ? raw.marks
        : 1;
    const tags = Array.isArray(raw.tags)
      ? raw.tags
          .filter((tag): tag is string => typeof tag === "string")
          .map((tag) => tag.trim())
          .filter(Boolean)
      : [];

    const validLevelId =
      typeof raw.levelId === "string" &&
      levels.some((node) => node.id === raw.levelId)
        ? raw.levelId
        : defaultLevel.id;
    const subjectId = resolveNodeId(
      nodes,
      raw.subjectId,
      SUBJECT_KINDS,
      defaultSubject.id,
    ) as string;
    const levelId =
      validLevelId === defaultLevel.id
        ? (getAncestorOfKind(nodes, subjectId, "level")?.id ?? defaultLevel.id)
        : validLevelId;
    const classId = resolveNodeId(nodes, raw.classId, ["class"]);
    const groupId = resolveNodeId(nodes, raw.groupId, ["group"]);
    const chapterId = resolveNodeId(nodes, raw.chapterId, ["chapter"]);
    const topicId = resolveNodeId(nodes, raw.topicId, ["topic"]);
    const examCategoryId =
      typeof raw.examCategoryId === "string" &&
      nodes.some((node) => node.id === raw.examCategoryId)
        ? raw.examCategoryId
        : undefined;
    const code =
      typeof raw.code === "string" && raw.code.trim()
        ? raw.code.trim()
        : `IMP-${String(existingCount + index + 1).padStart(3, "0")}`;

    questions.push({
      id: `q-import-${stamp}-${index}`,
      code,
      type,
      prompt,
      options,
      explanation,
      difficulty,
      marks,
      tags,
      status: "draft",
      levelId,
      classId,
      groupId,
      subjectId,
      chapterId,
      topicId,
      examCategoryId,
      author,
      createdAt: now,
      updatedAt: now,
      stats: { attempts: 0, correctRate: 0 },
    });
  }

  return { questions, error: null };
}
