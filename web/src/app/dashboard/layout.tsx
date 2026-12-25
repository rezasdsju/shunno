import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { StudentDataProvider } from "@/lib/student/store";
import { StudentNotificationsProvider } from "@/lib/student/notifications-context";
import { StudentShell } from "@/components/student/student-shell";
import { getServerSession } from "@/lib/auth-guard";
import { isAdminRole } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Student Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

async function StudentGuard({ children }: { children: ReactNode }) {
  const session = await getServerSession();

  if (!session) {
    redirect("/login?next=/dashboard/student");
  }

  if (isAdminRole(session.user.role)) {
    redirect("/admin");
  }

  return (
    <StudentDataProvider>
      <StudentNotificationsProvider>
        <StudentShell>{children}</StudentShell>
      </StudentNotificationsProvider>
    </StudentDataProvider>
  );
}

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
      <StudentGuard>{children}</StudentGuard>
    </Suspense>
  );
}
