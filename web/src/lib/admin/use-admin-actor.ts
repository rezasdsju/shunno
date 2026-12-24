"use client";

import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";

export const SYSTEM_ADMIN_ACTOR_ID = "current-admin";
export const SYSTEM_ADMIN_ACTOR_NAME = "Administrator";

export type AdminActor = {
  id: string;
  name: string;
  email: string;
  isAuthenticated: boolean;
};

/**
 * Resolves the signed-in admin from the Better Auth session. Falls back to a
 * neutral system actor when the session is still loading or unavailable.
 */
export function useAdminActor(): AdminActor {
  const { data: session } = authClient.useSession();
  const tEnums = useTranslations("Admin.enums");
  const user = session?.user;

  if (!user) {
    return {
      id: SYSTEM_ADMIN_ACTOR_ID,
      name: tEnums("role.admin"),
      email: "",
      isAuthenticated: false,
    };
  }

  return {
    id: user.id,
    name: user.name?.trim() || user.email || tEnums("role.admin"),
    email: user.email ?? "",
    isAuthenticated: true,
  };
}
