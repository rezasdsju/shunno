import { Suspense } from "react";
import type { ReactNode } from "react";
import { StudentDataProvider } from "@/lib/student/store";
import { StudentShell } from "@/components/student/student-shell";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center bg-background">
          <span
            role="status"
            aria-label="Loading student dashboard"
            className="size-6 animate-spin rounded-full border-2 border-border border-t-primary"
          />
        </div>
      }
    >
      <StudentDataProvider>
        <StudentShell>{children}</StudentShell>
      </StudentDataProvider>
    </Suspense>
  );
}