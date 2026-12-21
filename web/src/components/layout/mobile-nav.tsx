"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRightIcon,
  BookOpenIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  HouseIcon,
  LanguagesIcon,
  LibraryBigIcon,
  PencilLineIcon,
  SunMoonIcon,
  XIcon,
} from "lucide-react";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AUTH_ROUTES,
  isActiveRoute,
  NAV_ITEMS,
  type NavigationCopy,
} from "@/config/navigation";
import type { Language } from "@/lib/language";
import { cn } from "@/lib/utils";

const NAV_ICONS = {
  home: HouseIcon,
  questionBank: LibraryBigIcon,
  examinations: ClipboardCheckIcon,
  studyMaterials: BookOpenIcon,
  practice: PencilLineIcon,
} as const;

type MobileNavProps = {
  copy: NavigationCopy;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onNavigate: () => void;
};

export function MobileNav({
  copy,
  language,
  onLanguageChange,
  onNavigate,
}: MobileNavProps) {
  const pathname = usePathname();

  return (
    <SheetContent
      side="right"
      lang={language}
      showCloseButton={false}
      className={cn(
        "w-[min(22rem,88vw)] gap-0 border-border/60 bg-popover p-0 sm:max-w-sm",
        language === "bn" && "font-bengali",
      )}
    >
      <SheetHeader className="border-b border-border/60 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary font-sans text-primary-foreground shadow-sm shadow-primary/25"
              >
                <BookOpenIcon className="size-4" />
              </span>
              <SheetTitle className="text-base font-semibold tracking-tight">
                {copy.menuTitle}
              </SheetTitle>
            </div>
            <SheetDescription className="text-[13px] leading-relaxed">
              {copy.menuDescription}
            </SheetDescription>
          </div>
          <SheetClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={copy.closeMenu}
              />
            }
          >
            <XIcon aria-hidden="true" className="size-4" />
          </SheetClose>
        </div>
      </SheetHeader>

      <nav
        aria-label={copy.mobileNavigation}
        className="flex-1 overflow-y-auto px-4 py-4"
      >
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = isActiveRoute(item.href, pathname);
            const Icon = NAV_ICONS[item.key];

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-200",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                        : "bg-muted/70 text-muted-foreground group-hover:bg-muted group-hover:text-foreground",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-[18px]" />
                  </span>
                  <span className="flex-1 leading-none">{copy[item.key]}</span>
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="mr-1.5 size-1.5 rounded-full bg-primary"
                    />
                  ) : (
                    <ChevronRightIcon
                      aria-hidden="true"
                      className="mr-1 size-4 text-muted-foreground/50 transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border/60 p-4">
        <div className="rounded-2xl border border-border/60 bg-muted/30 p-1.5">
          <div className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2">
            <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <LanguagesIcon aria-hidden="true" className="size-4" />
              {copy.language}
            </span>
            <LanguageToggle
              value={language}
              onChange={onLanguageChange}
              label={copy.language}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2">
            <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <SunMoonIcon aria-hidden="true" className="size-4" />
              {copy.theme}
            </span>
            <ThemeToggle
              labels={{
                light: copy.light,
                dark: copy.dark,
                toggle: copy.toggleTheme,
              }}
            />
          </div>
        </div>
      </div>

      <SheetFooter className="gap-2.5 border-t border-border/60 bg-background/40 p-4">
        <Link
          href={AUTH_ROUTES.login}
          onClick={onNavigate}
          className={buttonVariants({
            variant: "outline",
            size: "lg",
            className: "h-11 w-full rounded-xl text-sm font-medium",
          })}
        >
          {copy.login}
        </Link>
        <Link
          href={AUTH_ROUTES.signUp}
          onClick={onNavigate}
          className={buttonVariants({
            size: "lg",
            className:
              "group/cta h-11 w-full gap-2 rounded-xl text-sm font-medium shadow-sm shadow-primary/25",
          })}
        >
          {copy.signUp}
          <ArrowRightIcon
            aria-hidden="true"
            className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
          />
        </Link>
      </SheetFooter>
    </SheetContent>
  );
}
