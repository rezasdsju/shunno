import type { Metadata } from "next";
import { Suspense } from "react";
import { QuestionBankExperience } from "@/components/question-bank/question-bank-experience";

export const metadata: Metadata = {
  title: "Question Bank",
  description:
    "Browse published SHUNNO practice questions by subject, chapter, difficulty and question type.",
  alternates: {
    canonical: "/question-bank",
  },
  openGraph: {
    title: "Question Bank | SHUNNO",
    description:
      "Browse published SHUNNO practice questions by subject, chapter, difficulty and question type.",
    url: "/question-bank",
  },
};

function QuestionBankSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
    >
      <div className="h-6 w-28 rounded-full bg-muted motion-safe:animate-pulse" />
      <div className="mt-4 h-10 w-full max-w-md rounded-lg bg-muted motion-safe:animate-pulse" />
      <div className="mt-3 h-5 w-full max-w-2xl rounded bg-muted motion-safe:animate-pulse" />
      <div className="mt-8 h-28 rounded-2xl border border-border/70 bg-card/60" />
      <div className="mt-8 grid gap-4">
        <div className="h-44 rounded-xl border border-border/70 bg-card/60" />
        <div className="h-44 rounded-xl border border-border/70 bg-card/60" />
      </div>
    </div>
  );
}

export default function QuestionBankPage() {
  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <Suspense fallback={<QuestionBankSkeleton />}>
        <QuestionBankExperience />
      </Suspense>
    </main>
  );
}
