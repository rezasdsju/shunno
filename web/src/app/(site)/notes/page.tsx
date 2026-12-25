import { Suspense } from "react";
import type { Metadata } from "next";
import { NotesLibrary } from "@/components/notes/notes-library";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Notes & PDF Materials",
  description:
    "Browse, preview, and download curated PDF study notes organized by class, subject, and chapter on SHUNNO.",
};

export default function NotesPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-48 w-full rounded-2xl" />
              ))}
            </div>
          </div>
        }
      >
        <NotesLibrary />
      </Suspense>
    </main>
  );
}
