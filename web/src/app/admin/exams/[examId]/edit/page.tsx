"use client";

import { useParams } from "next/navigation";
import { ExamEditor } from "@/components/admin/exams/exam-editor";

export default function EditExamPage() {
  const params = useParams<{ examId: string }>();
  return <ExamEditor examId={params.examId} />;
}
