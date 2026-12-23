import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeExperience } from "@/components/practice/practice-experience";

export const metadata: Metadata = {
  title: "Practice",
  description:
    "Practise subject-wise and chapter-wise questions from the SHUNNO question bank. Submit each answer to reveal the correct option and detailed explanation instantly.",
  alternates: {
    canonical: "/practice",
  },
};

export default function PracticePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[50svh] max-w-7xl items-center justify-center px-4 py-16">
          <span
            role="status"
            aria-label="Loading practice"
            className="size-6 animate-spin rounded-full border-2 border-border border-t-primary"
          />
        </div>
      }
    >
      <PracticeExperience />
    </Suspense>
  );
}
