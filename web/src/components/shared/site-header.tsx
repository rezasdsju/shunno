"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon, XIcon } from "lucide-react";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  getServerLanguage,
  getStoredLanguage,
  setStoredLanguage,
  subscribeToLanguage,
  type Language,
} from "@/lib/language";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", key: "home" },
  { href: "/question-bank", key: "questionBank" },
  { href: "/examinations", key: "examinations" },
  { href: "/study-materials", key: "studyMaterials" },
  { href: "/practice", key: "practice" },
] as const;

type Copy = {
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

const COPY: Record<Language, Copy> = {
  en: {
    home: "Home",
    questionBank: "Question Bank",
    examinations: "Examinations",
    studyMaterials: "Study Materials",
    practice: "Practice",
    login: "Login",
    signUp: "Sign Up",
    menuTitle: "Menu",
    menuDescription: "Site navigation and display preferences.",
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
    menuDescription: "সাইট নেভিগেশন ও ডিসপ্লে পছন্দসমূহ।",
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

function isActiveRoute(href: string, pathname: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SiteHeader() {
  const pathname = usePathname();
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getStoredLanguage,
    getServerLanguage,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const copy = COPY[language];

  const handleLanguageChange = (nextLanguage: Language) => {
    setStoredLanguage(nextLanguage);
  };

  const themeLabels = {
    light: copy.light,
    dark: copy.dark,
    toggle: copy.toggleTheme,
  };

  return (
    <header
      lang={language}
      className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="SHUNNO"
          className="flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold tracking-tight text-primary-foreground"
          >
            N
          </span>
          <span className="text-lg font-semibold tracking-tight">SHUNNO</span>
        </Link>

        <nav
          aria-label={copy.mainNavigation}
          className="hidden items-center gap-0.5 xl:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = isActiveRoute(item.href, pathname);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                {copy[item.key]}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 xl:flex">
          <LanguageToggle
            value={language}
            onChange={handleLanguageChange}
            label={copy.language}
          />
          <ThemeToggle labels={themeLabels} />
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
          <Link
            href="/login"
            className={buttonVariants({
              variant: "ghost",
              size: "lg",
              className: "px-3",
            })}
          >
            {copy.login}
          </Link>
          <Link
            href="/signup"
            className={buttonVariants({
              size: "lg",
              className: "px-3.5",
            })}
          >
            {copy.signUp}
          </Link>
        </div>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="xl:hidden"
                aria-label={copy.openMenu}
              />
            }
          >
            <MenuIcon aria-hidden="true" />
          </SheetTrigger>
          <SheetContent
            side="right"
            showCloseButton={false}
            className="w-[min(20rem,85vw)] gap-0 sm:max-w-xs"
          >
            <SheetHeader className="flex-row items-start justify-between gap-4 border-b p-4">
              <div className="space-y-1">
                <SheetTitle>{copy.menuTitle}</SheetTitle>
                <SheetDescription>{copy.menuDescription}</SheetDescription>
              </div>
              <SheetClose
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={copy.closeMenu}
                  />
                }
              >
                <XIcon aria-hidden="true" />
              </SheetClose>
            </SheetHeader>

            <nav
              aria-label={copy.mobileNavigation}
              className="flex-1 overflow-y-auto p-3"
            >
              <ul className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const isActive = isActiveRoute(item.href, pathname);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isActive
                            ? "bg-muted text-foreground"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                        )}
                      >
                        {copy[item.key]}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="space-y-3 border-t p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-muted-foreground">
                  {copy.language}
                </span>
                <LanguageToggle
                  value={language}
                  onChange={handleLanguageChange}
                  label={copy.language}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-muted-foreground">
                  {copy.theme}
                </span>
                <ThemeToggle labels={themeLabels} className="h-9" />
              </div>
            </div>

            <SheetFooter className="border-t p-4">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className: "w-full",
                })}
              >
                {copy.login}
              </Link>
              <Link
                href="/signup"
                onClick={() => setMenuOpen(false)}
                className={buttonVariants({
                  size: "lg",
                  className: "w-full",
                })}
              >
                {copy.signUp}
              </Link>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
