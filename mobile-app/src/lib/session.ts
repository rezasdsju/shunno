import { authClient } from "@/lib/auth-client";
import type { UserRole } from "@/lib/api/types";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
};

export function normalizeRole(role: string | null | undefined): UserRole {
  return role === "admin" ? "admin" : "student";
}

export function useAppSession() {
  const state = authClient.useSession();
  const user = (state.data?.user ?? null) as AppUser | null;
  return {
    session: state.data ?? null,
    user,
    role: normalizeRole(user?.role),
    isPending: state.isPending,
    error: state.error,
    refetch: state.refetch,
  };
}
