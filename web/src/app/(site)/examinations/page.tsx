import type { Metadata } from "next";
import { Suspense } from "react";
import { ExaminationBuilder } from "@/components/examinations/examination-builder";

export const metadata: Metadata = {
  title: "Examinations",
  description:
    "Build an instant SHUNNO examination by subject or chapter, choose the question count and set your own timer.",
  alternates: {
    canonical: "/examinations",
  },
  openGraph: {
    title: "Examinations | SHUNNO",
    description:
      "Build an instant SHUNNO examination by subject or chapter, choose the question count and set your own timer.",
    url: "/examinations",
  },
};

export default function ExaminationsPage() {
  return (
    <Suspense fallback={null}>
      <ExaminationBuilder />
    </Suspense>
  );
}
