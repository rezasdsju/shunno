import type { LucideIcon } from "lucide-react";
import {
  BarChart3Icon,
  BellIcon,
  BookmarkIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  HelpCircleIcon,
  HomeIcon,
  LibraryBigIcon,
  PenLineIcon,
  SettingsIcon,
  TrophyIcon,
} from "lucide-react";

export type StudentNavKey =
  | "overview"
  | "learning"
  | "questions"
  | "practice"
  | "exams"
  | "results"
  | "materials"
  | "saved"
  | "performance"
  | "notifications"
  | "profile";

export type StudentNavItem = {
  href: string;
  key: string;
  icon: LucideIcon;
  labelKey: StudentNavKey;
};

export type StudentNavGroup = {
  key: string;
  labelKey: string;
  items: StudentNavItem[];
};

export const STUDENT_NAV_GROUPS: StudentNavGroup[] = [
  {
    key: "overview",
    labelKey: "overview",
    items: [
      {
        href: "/dashboard/student",
        key: "overview",
        icon: HomeIcon,
        labelKey: "overview",
      },
    ],
  },
  {
    key: "learn",
    labelKey: "learn",
    items: [
      {
        href: "/dashboard/student/learning",
        key: "learning",
        icon: BookOpenIcon,
        labelKey: "learning",
      },
      {
        href: "/dashboard/student/questions",
        key: "questions",
        icon: HelpCircleIcon,
        labelKey: "questions",
      },
      {
        href: "/dashboard/student/practice",
        key: "practice",
        icon: PenLineIcon,
        labelKey: "practice",
      },
    ],
  },
  {
    key: "exams",
    labelKey: "exams",
    items: [
      {
        href: "/dashboard/student/exams",
        key: "exams",
        icon: CalendarCheckIcon,
        labelKey: "exams",
      },
      {
        href: "/dashboard/student/results",
        key: "results",
        icon: TrophyIcon,
        labelKey: "results",
      },
    ],
  },
  {
    key: "library",
    labelKey: "library",
    items: [
      {
        href: "/dashboard/student/materials",
        key: "materials",
        icon: LibraryBigIcon,
        labelKey: "materials",
      },
      {
        href: "/dashboard/student/saved",
        key: "saved",
        icon: BookmarkIcon,
        labelKey: "saved",
      },
    ],
  },
  {
    key: "insights",
    labelKey: "insights",
    items: [
      {
        href: "/dashboard/student/performance",
        key: "performance",
        icon: BarChart3Icon,
        labelKey: "performance",
      },
    ],
  },
  {
    key: "account",
    labelKey: "account",
    items: [
      {
        href: "/dashboard/student/notifications",
        key: "notifications",
        icon: BellIcon,
        labelKey: "notifications",
      },
      {
        href: "/dashboard/student/profile",
        key: "profile",
        icon: SettingsIcon,
        labelKey: "profile",
      },
    ],
  },
];

export const ALL_STUDENT_NAV = STUDENT_NAV_GROUPS.flatMap(
  (group) => group.items,
);

export function getStudentNavItem(pathname: string) {
  return ALL_STUDENT_NAV.find(
    (item) =>
      pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
}