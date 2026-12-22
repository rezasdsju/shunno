export const NAV_ITEMS = [
  { href: "/", key: "home" },
  { href: "/question-bank", key: "questionBank" },
  { href: "/examinations", key: "examinations" },
  { href: "/study-materials", key: "studyMaterials" },
  { href: "/practice", key: "practice" },
  { href: "/admin", key: "dashboard" },
] as const;

export const AUTH_ROUTES = {
  login: "/login",
  signUp: "/register",
} as const;

export type NavigationItemKey = (typeof NAV_ITEMS)[number]["key"];

export function isActiveRoute(href: string, pathname: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}
