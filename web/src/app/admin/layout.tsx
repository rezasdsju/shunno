import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense } from "react";
import {
  AdminShell,
  AdminShellLoading,
} from "@/components/admin/shell/admin-shell";
import { AdminDataProvider } from "@/lib/admin/store";
import { getServerSession } from "@/lib/auth-guard";
import { isAdminRole } from "@/lib/roles";

export const metadata: Metadata = {
  title: {
    default: "Admin console",
    template: "%s | SHUNNO Admin",
  },
  description:
    "Role-protected SHUNNO admin workspace for managing academics, questions, exams, students and study materials.",
  robots: {
    index: false,
    follow: false,
  },
};

async function AdminGuard({ children }: { children: ReactNode }) {
  const session = await getServerSession();

  if (!session) {
    redirect("/login?next=/admin");
  }

  if (!isAdminRole(session.user.role)) {
    redirect("/dashboard/student");
  }

  return (
    <AdminDataProvider>
      <AdminShell>{children}</AdminShell>
    </AdminDataProvider>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellLoading />}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
