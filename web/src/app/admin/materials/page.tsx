import { Suspense } from "react";
import { AdminNotesManager } from "@/components/notes/admin-notes-manager";
import { PageSkeleton } from "@/components/admin/ui/states";

export default function AdminMaterialsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminNotesManager />
    </Suspense>
  );
}
