"use client";

import { useParams } from "next/navigation";
import { QuestionEditor } from "@/components/admin/questions/question-editor";

export default function EditQuestionPage() {
  const params = useParams<{ questionId: string }>();
  return <QuestionEditor questionId={params.questionId} />;
}
