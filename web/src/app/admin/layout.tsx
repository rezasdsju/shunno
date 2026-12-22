import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { AdminShell, AdminShellLoading } from "@/components/admin/shell/admin-shell";
import { AdminDataProvider } from "@/lib/admin/store";

export const metadata: Metadata = {
  title: {
    default: "Admin console",
    template: "%s | SHUNNO Admin",
  },
  description:
    "Frontend preview of the SHUNNO admin console for managing academics, questions, exams, students and study materials.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellLoading />}>
      <AdminDataProvider>
        <AdminShell>{children}</AdminShell>
      </AdminDataProvider>
    </Suspense>
  );
}
