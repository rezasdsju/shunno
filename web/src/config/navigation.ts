import type { Language } from "@/lib/language";

export const NAV_ITEMS = [
  { href: "/", key: "home" },
  { href: "/question-bank", key: "questionBank" },
  { href: "/examinations", key: "examinations" },
  { href: "/study-materials", key: "studyMaterials" },
  { href: "/practice", key: "practice" },
] as const;

export const AUTH_ROUTES = {
  login: "/login",
  signUp: "/signup",
} as const;

export type NavigationCopy = {
  home: string;
  questionBank: string;
  examinations: string;
  studyMaterials: string;
  practice: string;
  login: string;
  signUp: string;
  menuTitle: string;
  menuDescription: string;
  openMenu: string;
  closeMenu: string;
  mainNavigation: string;
  mobileNavigation: string;
  language: string;
  theme: string;
  light: string;
  dark: string;
  toggleTheme: string;
};

export const NAVIGATION_COPY: Record<Language, NavigationCopy> = {
  en: {
    home: "Home",
    questionBank: "Question Bank",
    examinations: "Examinations",
    studyMaterials: "Study Materials",
    practice: "Practice",
    login: "Login",
    signUp: "Sign Up",
    menuTitle: "Menu",
    menuDescription: "Explore NEERAV and tailor your view.",
    openMenu: "Open navigation menu",
    closeMenu: "Close navigation menu",
    mainNavigation: "Main navigation",
    mobileNavigation: "Mobile navigation",
    language: "Language",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    toggleTheme: "Toggle light and dark theme",
  },
  bn: {
    home: "হোম",
    questionBank: "প্রশ্নব্যাংক",
    examinations: "পরীক্ষা",
    studyMaterials: "পড়াশোনার উপকরণ",
    practice: "অনুশীলন",
    login: "লগইন",
    signUp: "নিবন্ধন",
    menuTitle: "মেনু",
    menuDescription: "NEERAV অন্বেষণ করুন এবং আপনার ভিউ পছন্দমতো সাজান।",
    openMenu: "নেভিগেশন মেনু খুলুন",
    closeMenu: "নেভিগেশন মেনু বন্ধ করুন",
    mainNavigation: "প্রধান নেভিগেশন",
    mobileNavigation: "মোবাইল নেভিগেশন",
    language: "ভাষা",
    theme: "থিম",
    light: "লাইট",
    dark: "ডার্ক",
    toggleTheme: "লাইট ও ডার্ক থিম পরিবর্তন করুন",
  },
};

export function isActiveRoute(href: string, pathname: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}
