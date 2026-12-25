import type { UserMenuUser } from "@/components/layout/user-menu";
import { getDashboardRoute, isAdminRole } from "@/lib/roles";

export type NavigationUser = UserMenuUser | null;

export const PUBLIC_NAV_ITEMS = [
  { href: "/", key: "home" },
  { href: "/question-bank", key: "questionBank" },
  { href: "/examinations", key: "examinations" },
  { href: "/practice", key: "practice" },
  { href: "/notes", key: "notes" },
] as const;

export const NAV_ITEMS = PUBLIC_NAV_ITEMS;

export const DASHBOARD_ROUTES = {
  admin: { href: "/admin", key: "adminDashboard" },
  student: { href: "/dashboard/student", key: "dashboard" },
} as const;

export const AUTH_ROUTES = {
  login: "/login",
  signUp: "/register",
} as const;

export type NavigationItemKey =
  | (typeof PUBLIC_NAV_ITEMS)[number]["key"]
  | (typeof DASHBOARD_ROUTES)[keyof typeof DASHBOARD_ROUTES]["key"];

export function getNavigationItems(user: NavigationUser) {
  const items: Array<{
    href: string;
    key: NavigationItemKey;
  }> = [...PUBLIC_NAV_ITEMS];

  if (!user) {
    return items;
  }

  const dashboard = isAdminRole(user.role)
    ? DASHBOARD_ROUTES.admin
    : DASHBOARD_ROUTES.student;

  return [...items, dashboard];
}

export function getActiveDashboardHref(role?: string | null) {
  return getDashboardRoute(role);
}

export function isActiveRoute(href: string, pathname: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}
