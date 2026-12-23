import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamRunner } from "@/components/examinations/exam-runner";

export const metadata: Metadata = {
  title: "Examination",
  description: "Complete your SHUNNO instant examination and review the result.",
  robots: {
    index: false,
    follow: false,
  },
};

async function ExaminationSessionContent({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  return <ExamRunner key={sessionId} sessionId={sessionId} />;
}

export default function ExaminationSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ExaminationSessionContent params={params} />
    </Suspense>
  );
}
