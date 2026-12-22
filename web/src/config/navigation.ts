import type { UserMenuUser } from "@/components/layout/user-menu";

export type NavigationUser = UserMenuUser | null;

export const PUBLIC_NAV_ITEMS = [
  { href: "/", key: "home" },
  { href: "/question-bank", key: "questionBank" },
  { href: "/examinations", key: "examinations" },
  { href: "/study-materials", key: "studyMaterials" },
  { href: "/practice", key: "practice" },
] as const;

export const NAV_ITEMS = PUBLIC_NAV_ITEMS;

export const DASHBOARD_ITEMS = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/admin", key: "adminDashboard" },
] as const;

export const AUTH_ROUTES = {
  login: "/login",
  signUp: "/register",
} as const;

export type NavigationItemKey =
  | (typeof PUBLIC_NAV_ITEMS)[number]["key"]
  | (typeof DASHBOARD_ITEMS)[number]["key"];

export function getNavigationItems(user: NavigationUser) {
  const items = [...PUBLIC_NAV_ITEMS];

  if (!user) {
    return items;
  }

  const isAdmin = user.role === "admin" || user.role === "administrator";
  const dashboard = isAdmin ? DASHBOARD_ITEMS[1] : DASHBOARD_ITEMS[0];

  return [...items, dashboard];
}

export function isActiveRoute(href: string, pathname: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}