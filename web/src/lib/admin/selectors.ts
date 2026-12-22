import { localized } from "@/lib/admin/format";
import type {
  AcademicNode,
  Exam,
  Language,
  Material,
  ModerationReport,
  Question,
  Student,
} from "@/lib/admin/types";

export function getNodeById(nodes: AcademicNode[], id: string | undefined) {
  return id ? nodes.find((node) => node.id === id) : undefined;
}

export function nodeName(
  nodes: AcademicNode[],
  id: string | undefined,
  locale: Language,
) {
  const node = getNodeById(nodes, id);
  return node ? localized(node.name, locale) : "—";
}

export function nodePathLabel(
  nodes: AcademicNode[],
  id: string | undefined,
  locale: Language,
  separator = " / ",
) {
  return (
    getNodePath(nodes, id)
      .map((node) => localized(node.name, locale))
      .join(separator) || "—"
  );
}

export function getNodeChildren(nodes: AcademicNode[], parentId: string | null) {
  return nodes
    .filter((node) => node.parentId === parentId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function getNodePath(nodes: AcademicNode[], id: string | undefined) {
  const path: AcademicNode[] = [];
  let current = getNodeById(nodes, id);
  let guard = 0;
  while (current && guard < 20) {
    path.unshift(current);
    current = getNodeById(nodes, current.parentId ?? undefined);
    guard += 1;
  }
  return path;
}

export function getDescendantIds(nodes: AcademicNode[], id: string) {
  const result = new Set<string>([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const node of nodes) {
      if (node.parentId && result.has(node.parentId) && !result.has(node.id)) {
        result.add(node.id);
        changed = true;
      }
    }
  }
  return result;
}

export function countNodeContent(
  nodes: AcademicNode[],
  id: string,
  questions: Question[],
  exams: Exam[],
  materials: Material[],
) {
  const ids = getDescendantIds(nodes, id);
  return {
    questions: questions.filter(
      (item) =>
        ids.has(item.levelId) ||
        (item.classId ? ids.has(item.classId) : false) ||
        (item.subjectId ? ids.has(item.subjectId) : false) ||
        (item.chapterId ? ids.has(item.chapterId) : false) ||
        (item.topicId ? ids.has(item.topicId) : false),
    ).length,
    exams: exams.filter(
      (item) =>
        ids.has(item.levelId) ||
        (item.classId ? ids.has(item.classId) : false) ||
        (item.subjectId ? ids.has(item.subjectId) : false) ||
        (item.examCategoryId ? ids.has(item.examCategoryId) : false),
    ).length,
    materials: materials.filter(
      (item) =>
        ids.has(item.levelId) ||
        (item.subjectId ? ids.has(item.subjectId) : false) ||
        (item.chapterId ? ids.has(item.chapterId) : false),
    ).length,
  };
}

export function getQuestionTaxonomy(nodes: AcademicNode[], question: Question) {
  return getNodePath(nodes, question.topicId ?? question.chapterId ?? question.subjectId);
}

export function getSubjectLabel(nodes: AcademicNode[], id: string | undefined) {
  return getNodeById(nodes, id)?.name;
}

export function getExamQuestionMarks(questions: Question[], ids: string[]) {
  return ids.reduce((sum, id) => {
    const question = questions.find((item) => item.id === id);
    return sum + (question?.marks ?? 0);
  }, 0);
}

export function getStudent(students: Student[], id: string) {
  return students.find((item) => item.id === id);
}

export function getExam(exams: Exam[], id: string) {
  return exams.find((item) => item.id === id);
}

export function getReportTarget(
  report: ModerationReport,
  questions: Question[],
  materials: Material[],
) {
  if (report.targetType === "material") {
    return materials.find((item) => item.id === report.targetId);
  }
  return questions.find((item) => item.id === report.targetId);
}

export function searchText(...values: Array<string | undefined | null>) {
  return values.filter(Boolean).join(" ").toLocaleLowerCase();
}
