"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { NotesLibrary } from "@/components/notes/notes-library";
import { PageHeader } from "@/components/student/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function StudentMaterialsPage() {
  const t = useTranslations("Notes");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
      />
      <Suspense
        fallback={
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-48 w-full rounded-2xl" />
            ))}
          </div>
        }
      >
        <NotesLibrary embedded />
      </Suspense>
    </div>
  );
}
