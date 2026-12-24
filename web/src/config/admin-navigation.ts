import type { LucideIcon } from "lucide-react";
import {
  BookOpenIcon,
  ClipboardCheckIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  LibraryBigIcon,
  MegaphoneIcon,
  ChartColumnIcon,
  ScrollTextIcon,
  SettingsIcon,
  ShieldCheckIcon,
  TrophyIcon,
  UserCogIcon,
  UserRoundIcon,
  UsersIcon,
} from "lucide-react";

export type AdminNavKey =
  | "overview"
  | "analytics"
  | "academics"
  | "questions"
  | "exams"
  | "results"
  | "students"
  | "materials"
  | "moderation"
  | "announcements"
  | "team"
  | "audit"
  | "profile"
  | "settings";

export type AdminNavItem = {
  key: AdminNavKey;
  href: string;
  icon: LucideIcon;
};

export type AdminNavSection = {
  id: "workspace" | "learning" | "operations" | "administration";
  items: AdminNavItem[];
};

export const ADMIN_NAV_SECTIONS: AdminNavSection[] = [
  {
    id: "workspace",
    items: [
      { key: "overview", href: "/admin", icon: LayoutDashboardIcon },
      { key: "analytics", href: "/admin/analytics", icon: ChartColumnIcon },
    ],
  },
  {
    id: "learning",
    items: [
      { key: "academics", href: "/admin/academics", icon: GraduationCapIcon },
      { key: "questions", href: "/admin/questions", icon: LibraryBigIcon },
      { key: "exams", href: "/admin/exams", icon: ClipboardCheckIcon },
      { key: "results", href: "/admin/results", icon: TrophyIcon },
      { key: "students", href: "/admin/students", icon: UsersIcon },
      { key: "materials", href: "/admin/materials", icon: BookOpenIcon },
    ],
  },
  {
    id: "operations",
    items: [
      { key: "moderation", href: "/admin/moderation", icon: ShieldCheckIcon },
      { key: "announcements", href: "/admin/announcements", icon: MegaphoneIcon },
    ],
  },
  {
    id: "administration",
    items: [
      { key: "team", href: "/admin/team", icon: UserCogIcon },
      { key: "audit", href: "/admin/audit-logs", icon: ScrollTextIcon },
      { key: "profile", href: "/admin/profile", icon: UserRoundIcon },
      { key: "settings", href: "/admin/settings", icon: SettingsIcon },
    ],
  },
];

export const ADMIN_NAV_ITEMS = ADMIN_NAV_SECTIONS.flatMap((section) => section.items);

export const ADMIN_QUICK_CREATE: Array<{
  key: "newQuestion" | "newExam" | "newMaterial" | "newAnnouncement";
  href: string;
  icon: LucideIcon;
}> = [
  { key: "newQuestion", href: "/admin/questions/new", icon: LibraryBigIcon },
  { key: "newExam", href: "/admin/exams/new", icon: ClipboardCheckIcon },
  { key: "newMaterial", href: "/admin/materials?create=1", icon: BookOpenIcon },
  { key: "newAnnouncement", href: "/admin/announcements?create=1", icon: MegaphoneIcon },
];

export function isAdminNavActive(href: string, pathname: string) {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findActiveAdminNav(pathname: string): AdminNavItem | undefined {
  const matches = ADMIN_NAV_ITEMS.filter((item) =>
    isAdminNavActive(item.href, pathname),
  );
  return matches.sort((a, b) => b.href.length - a.href.length)[0];
}
